using System.IO;
using System.Runtime.InteropServices;
using System.Text;

namespace LinguaPulse.Wpf.Services;

/// <summary>
/// Captures microphone audio as 16 kHz mono 16-bit PCM through the classic
/// winmm waveIn API (ships with Windows, zero extra dependencies) and hands
/// out complete RIFF/WAV bytes for POST /api/assess/speech. The server caps
/// uploads at 30 s / 1.4 MB (Azure REST limit), so recording is expected to
/// stop at <see cref="MaxRecordingSeconds"/>.
/// </summary>
public sealed class SpeechRecorder : IDisposable
{
    /// <summary>Server-side duration cap for pronunciation audio (seconds).</summary>
    public const int MaxRecordingSeconds = 30;

    private const int SampleRate = 16000;
    private const int BitsPerSample = 16;
    private const int Channels = 1;
    private const int BytesPerSecond = SampleRate * Channels * BitsPerSample / 8;
    private const int BufferMilliseconds = 250;
    private const int BufferBytes = BytesPerSecond * BufferMilliseconds / 1000;
    private const int BufferCount = 6; // 1.5 s of headroom against callback stutter

    private const int WaveMapper = -1;
    private const int CallbackFunction = 0x00030000;
    private const int WaveInDataMessage = 0x3C0; // MM_WIM_DATA
    private const int HeaderSize = 64; // sizeof(WAVEHDR) on x64 with packing

    [StructLayout(LayoutKind.Sequential)]
    private struct WaveFormatEx
    {
        public short FormatTag;
        public short Channels;
        public int SamplesPerSecond;
        public int AverageBytesPerSecond;
        public short BlockAlign;
        public short BitsPerSample;
        public short ExtraSize;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct WaveHeader
    {
        public IntPtr Data;
        public uint BufferLength;
        public uint BytesRecorded;
        public IntPtr User;
        public uint Flags;
        public uint Loops;
        public IntPtr Next;
        public IntPtr Reserved;
    }

    private delegate void WaveInProc(IntPtr deviceHandle, int message, IntPtr instance, IntPtr wParam, IntPtr lParam);

    [DllImport("winmm.dll")]
    private static extern int waveInOpen(out IntPtr deviceHandle, int deviceId, ref WaveFormatEx format, WaveInProc? callback, IntPtr callbackInstance, int flags);

    [DllImport("winmm.dll")]
    private static extern int waveInClose(IntPtr deviceHandle);

    [DllImport("winmm.dll")]
    private static extern int waveInStart(IntPtr deviceHandle);

    [DllImport("winmm.dll")]
    private static extern int waveInReset(IntPtr deviceHandle);

    [DllImport("winmm.dll")]
    private static extern int waveInAddBuffer(IntPtr deviceHandle, IntPtr header, int headerSize);

    [DllImport("winmm.dll")]
    private static extern int waveInPrepareHeader(IntPtr deviceHandle, IntPtr header, int headerSize);

    [DllImport("winmm.dll")]
    private static extern int waveInUnprepareHeader(IntPtr deviceHandle, IntPtr header, int headerSize);

    [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
    private static extern int waveInGetErrorText(int errorCode, StringBuilder text, int textSize);

    private IntPtr deviceHandle;
    private IntPtr[] headerPointers = [];
    private IntPtr[] dataPointers = [];
    private WaveInProc? callback; // rooted reference so the GC never collects the active callback
    private bool isRecording;
    private DateTime startedAtUtc;
    private long recordedByteCount;
    private readonly object stateLock = new();

    public bool IsRecording => isRecording;

    /// <summary>Milliseconds elapsed since StartRecording; 0 when not recording.</summary>
    public int ElapsedMs => isRecording ? (int)(DateTime.UtcNow - startedAtUtc).TotalMilliseconds : 0;

    /// <summary>Bytes captured so far (approximate, from the waveIn callbacks).</summary>
    public long CapturedBytes => Interlocked.Read(ref recordedByteCount);

    /// <summary>
    /// Opens the default microphone and starts streaming into a ring of
    /// waveIn buffers. Throws <see cref="InvalidOperationException"/> with a
    /// winmm error description when no capture device is available.
    /// </summary>
    public void StartRecording()
    {
        if (disposed)
        {
            throw new ObjectDisposedException(nameof(SpeechRecorder));
        }
        lock (stateLock)
        {
            if (isRecording)
            {
                throw new InvalidOperationException("录音已在进行中，请先停止当前录音");
            }
        }

        var format = new WaveFormatEx
        {
            FormatTag = 1, // WAVE_FORMAT_PCM
            Channels = Channels,
            SamplesPerSecond = SampleRate,
            AverageBytesPerSecond = BytesPerSecond,
            BlockAlign = Channels * BitsPerSample / 8,
            BitsPerSample = BitsPerSample,
            ExtraSize = 0,
        };

        callback = OnWaveInMessage;
        recordedByteCount = 0;
        startedAtUtc = DateTime.UtcNow;

        int openResult = waveInOpen(out deviceHandle, WaveMapper, ref format, callback, IntPtr.Zero, CallbackFunction);
        if (openResult != 0)
        {
            callback = null;
            throw new InvalidOperationException("无法打开麦克风：" + DescribeWinmmError(openResult) + "（请检查系统录音设备与隐私权限）");
        }

        headerPointers = new IntPtr[BufferCount];
        dataPointers = new IntPtr[BufferCount];
        try
        {
            for (int index = 0; index < BufferCount; index++)
            {
                dataPointers[index] = Marshal.AllocHGlobal(BufferBytes);
                var header = new WaveHeader
                {
                    Data = dataPointers[index],
                    BufferLength = BufferBytes,
                };
                headerPointers[index] = Marshal.AllocHGlobal(HeaderSize);
                Marshal.StructureToPtr(header, headerPointers[index], false);

                int prepareResult = waveInPrepareHeader(deviceHandle, headerPointers[index], HeaderSize);
                if (prepareResult != 0)
                {
                    throw new InvalidOperationException("初始化录音缓冲失败：" + DescribeWinmmError(prepareResult));
                }
                int addResult = waveInAddBuffer(deviceHandle, headerPointers[index], HeaderSize);
                if (addResult != 0)
                {
                    throw new InvalidOperationException("启动录音缓冲失败：" + DescribeWinmmError(addResult));
                }
            }

            int startResult = waveInStart(deviceHandle);
            if (startResult != 0)
            {
                throw new InvalidOperationException("启动录音失败：" + DescribeWinmmError(startResult));
            }

            lock (stateLock)
            {
                isRecording = true;
                startedAtUtc = DateTime.UtcNow;
            }
        }
        catch (Exception)
        {
            ReleaseDevice();
            throw;
        }
    }

    /// <summary>
    /// Stops capture and returns the complete RIFF/WAV payload (44-byte header
    /// + PCM data). Throws when no recording is in progress.
    /// </summary>
    public byte[] StopAndSave()
    {
        lock (stateLock)
        {
            if (!isRecording)
            {
                throw new InvalidOperationException("当前没有进行中的录音");
            }
            isRecording = false;
        }

        int resetResult = waveInReset(deviceHandle);
        if (resetResult != 0)
        {
            ReleaseDevice();
            throw new InvalidOperationException("停止录音失败：" + DescribeWinmmError(resetResult));
        }

        long capturedBytes = Interlocked.Read(ref recordedByteCount);
        using MemoryStream pcmStream = new();
        for (int index = 0; index < headerPointers.Length; index++)
        {
            IntPtr headerPointer = headerPointers[index];
            if (headerPointer == IntPtr.Zero)
            {
                continue;
            }
            var header = Marshal.PtrToStructure<WaveHeader>(headerPointer);
            int unprepareResult = waveInUnprepareHeader(deviceHandle, headerPointer, HeaderSize);
            if (unprepareResult != 0)
            {
                ReleaseDevice();
                throw new InvalidOperationException("清理录音缓冲失败：" + DescribeWinmmError(unprepareResult));
            }

            // Copy what actually arrived; each buffer holds at most BufferBytes.
            int copyLength = (int)Math.Min(header.BytesRecorded, header.BufferLength);
            if (copyLength > 0)
            {
                byte[] chunk = new byte[copyLength];
                Marshal.Copy(header.Data, chunk, 0, copyLength);
                pcmStream.Write(chunk, 0, copyLength);
            }
        }

        ReleaseDevice();
        byte[] pcm = pcmStream.ToArray();
        if (pcm.Length == 0 && capturedBytes > 0)
        {
            throw new InvalidOperationException("录音缓冲为空：麦克风采集到 0 字节数据，请检查设备");
        }
        return BuildWavFile(pcm);
    }

    /// <summary>Stops and discards any in-flight capture (best effort).</summary>
    public void CancelRecording()
    {
        if (!isRecording)
        {
            return;
        }
        _ = waveInReset(deviceHandle);
        for (int index = 0; index < headerPointers.Length; index++)
        {
            if (headerPointers[index] != IntPtr.Zero)
            {
                _ = waveInUnprepareHeader(deviceHandle, headerPointers[index], HeaderSize);
            }
        }
        ReleaseDevice();
    }

    /// <summary>WavBytesPerSecond → lets the UI estimate server-side duration caps.</summary>
    public const int WavBytesPerSecond = BytesPerSecond;

    private void OnWaveInMessage(IntPtr messageDeviceHandle, int message, IntPtr instance, IntPtr wParam, IntPtr lParam)
    {
        // Runs on the winmm callback thread: keep it minimal. Data copying
        // happens in StopAndSave after waveInReset has drained the callbacks.
        if (message != WaveInDataMessage || wParam == IntPtr.Zero)
        {
            return;
        }
        var header = Marshal.PtrToStructure<WaveHeader>(wParam);
        Interlocked.Add(ref recordedByteCount, header.BytesRecorded);
        bool stillRecording;
        lock (stateLock)
        {
            stillRecording = isRecording;
        }
        if (stillRecording)
        {
            // Requeue the drained buffer; failures here only reduce headroom
            // (the remaining ring buffers keep capture alive).
            _ = waveInAddBuffer(messageDeviceHandle, wParam, HeaderSize);
        }
    }

    private void ReleaseDevice()
    {
        foreach (IntPtr headerPointer in headerPointers)
        {
            if (headerPointer != IntPtr.Zero)
            {
                Marshal.FreeHGlobal(headerPointer);
            }
        }
        foreach (IntPtr dataPointer in dataPointers)
        {
            if (dataPointer != IntPtr.Zero)
            {
                Marshal.FreeHGlobal(dataPointer);
            }
        }
        headerPointers = [];
        dataPointers = [];
        if (deviceHandle != IntPtr.Zero)
        {
            int closeResult = waveInClose(deviceHandle);
            if (closeResult != 0)
            {
                System.Diagnostics.Debug.WriteLine("waveInClose failed: " + DescribeWinmmError(closeResult));
            }
            deviceHandle = IntPtr.Zero;
        }
        callback = null;
    }

    /// <summary>Builds the 44-byte RIFF/WAVE header expected by Azure Speech.</summary>
    private static byte[] BuildWavFile(byte[] pcmData)
    {
        int dataByteLength = pcmData.Length;
        byte[] wav = new byte[44 + dataByteLength];
        Encoding.ASCII.GetBytes("RIFF").CopyTo(wav, 0);
        WriteLittleEndianUInt32(wav, 4, (uint)(36 + dataByteLength));
        Encoding.ASCII.GetBytes("WAVE").CopyTo(wav, 8);
        Encoding.ASCII.GetBytes("fmt ").CopyTo(wav, 12);
        WriteLittleEndianUInt32(wav, 16, 16); // PCM chunk size
        WriteLittleEndianUInt16(wav, 20, 1); // AudioFormat = PCM
        WriteLittleEndianUInt16(wav, 22, Channels);
        WriteLittleEndianUInt32(wav, 24, SampleRate);
        WriteLittleEndianUInt32(wav, 28, BytesPerSecond);
        WriteLittleEndianUInt16(wav, 32, Channels * BitsPerSample / 8); // block align
        WriteLittleEndianUInt16(wav, 34, BitsPerSample);
        Encoding.ASCII.GetBytes("data").CopyTo(wav, 36);
        WriteLittleEndianUInt32(wav, 40, (uint)dataByteLength);
        pcmData.CopyTo(wav, 44);
        return wav;
    }

    private static void WriteLittleEndianUInt16(byte[] target, int offset, ushort value)
    {
        target[offset] = (byte)(value & 0xFF);
        target[offset + 1] = (byte)(value >> 8);
    }

    private static void WriteLittleEndianUInt32(byte[] target, int offset, uint value)
    {
        target[offset] = (byte)(value & 0xFF);
        target[offset + 1] = (byte)((value >> 8) & 0xFF);
        target[offset + 2] = (byte)((value >> 16) & 0xFF);
        target[offset + 3] = (byte)((value >> 24) & 0xFF);
    }

    private static string DescribeWinmmError(int errorCode)
    {
        StringBuilder text = new(256);
        int textResult = waveInGetErrorText(errorCode, text, text.Capacity);
        string description = textResult == 0 && text.Length > 0 ? text.ToString() : "未知 winmm 错误";
        return $"{description} (0x{errorCode:X})";
    }

    private bool disposed;

    public void Dispose()
    {
        if (disposed)
        {
            return;
        }
        disposed = true;
        if (isRecording)
        {
            CancelRecording();
        }
        GC.SuppressFinalize(this);
    }
}
