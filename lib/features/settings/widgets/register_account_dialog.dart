import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/models/cloud_sync_models.dart';
import '../../../core/services/app_state.dart';

/// Modal dialog shown when the user taps "注册新账号".
///
/// Requires the mandatory registration inputs explicitly (username, password,
/// password confirmation and, when the server rules demand it, an email
/// address) instead of silently reusing the login form values. The rules
/// (minimum lengths, email requirement, strong-password flag) are fetched
/// from the server's public site-info endpoint and mirrored in both the
/// field decoration and the validators, so the dialog always matches the
/// server-side contract.
class RegisterAccountDialog extends StatefulWidget {
  const RegisterAccountDialog({super.key});

  @override
  State<RegisterAccountDialog> createState() => _RegisterAccountDialogState();
}

class _RegisterAccountDialogState extends State<RegisterAccountDialog> {
  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();
  final TextEditingController _userController = TextEditingController();
  final TextEditingController _passController = TextEditingController();
  final TextEditingController _confirmController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _displayNameController = TextEditingController();

  bool _busy = false;
  bool _rulesLoading = true;
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  RegistrationRules _rules = RegistrationRules.defaults;
  String? _errorText;

  @override
  void initState() {
    super.initState();
    _loadRules();
  }

  @override
  void dispose() {
    _userController.dispose();
    _passController.dispose();
    _confirmController.dispose();
    _emailController.dispose();
    _displayNameController.dispose();
    super.dispose();
  }

  Future<void> _loadRules() async {
    try {
      final rules = await context.read<AppState>().fetchRegistrationRules();
      if (!mounted) return;
      setState(() {
        _rules = rules;
        _rulesLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      // Keep the safe defaults: the dialog stays usable offline.
      setState(() => _rulesLoading = false);
    }
  }

  String? _validateUsername(String? value) {
    final username = (value ?? '').trim();
    if (username.isEmpty) return '请输入用户名';
    if (username.length < _rules.minUsernameLength) {
      return '用户名至少 ${_rules.minUsernameLength} 位';
    }
    return null;
  }

  String? _validatePassword(String? value) {
    final password = value ?? '';
    if (password.isEmpty) return '请输入密码';
    if (password.length < _rules.minPasswordLength) {
      return '密码至少 ${_rules.minPasswordLength} 位';
    }
    if (_rules.requireStrongPassword &&
        (!password.contains(RegExp(r'[A-Za-z]')) ||
            !password.contains(RegExp(r'\d')))) {
      return '密码必须同时包含字母和数字';
    }
    return null;
  }

  String? _validateConfirm(String? value) {
    if ((value ?? '').isEmpty) return '请再次输入密码';
    if (value != _passController.text) return '两次输入的密码不一致';
    return null;
  }

  String? _validateEmail(String? value) {
    final email = (value ?? '').trim();
    if (email.isEmpty) {
      return _rules.requireEmail ? '请输入邮箱' : null;
    }
    if (email.length > 120) return '邮箱最多 120 个字符';
    final pattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');
    if (!pattern.hasMatch(email)) return '邮箱格式不正确';
    return null;
  }

  Future<void> _submit() async {
    final form = _formKey.currentState;
    if (form == null || !form.validate()) return;
    setState(() {
      _busy = true;
      _errorText = null;
    });
    try {
      await context.read<AppState>().registerCloudAccount(
            username: _userController.text.trim(),
            password: _passController.text,
            email: _emailController.text.trim(),
            displayName: _displayNameController.text.trim(),
          );
      if (!mounted) return;
      final appState = context.read<AppState>();
      Navigator.of(context).pop(
        '注册并登录成功！已同步云端配置 · 当前水平 '
        '${appState.cloudLevel?.cefrLevel ?? 'A2'}',
      );
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _errorText = '注册失败：$error';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return AlertDialog(
      title: const Text('注册新账号'),
      content: SizedBox(
        width: 420,
        child: _rulesLoading
            ? const Padding(
                padding: EdgeInsets.symmetric(vertical: 32),
                child: Center(
                  child: SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ),
              )
            : Form(
                key: _formKey,
                autovalidateMode: AutovalidateMode.onUserInteraction,
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        '带 * 为必填项。注册成功后将自动登录并同步云端配置与学习数据。',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _userController,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.newUsername],
                        enabled: !_busy,
                        maxLength: 32,
                        validator: _validateUsername,
                        decoration: const InputDecoration(
                          labelText: '用户名 *',
                          hintText: '至少 2 位，仅限字母数字下划线',
                          border: OutlineInputBorder(),
                          counterText: '',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _passController,
                        obscureText: _obscurePassword,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.newPassword],
                        enabled: !_busy,
                        maxLength: 64,
                        validator: _validatePassword,
                        onChanged: (_) {
                          if (_confirmController.text.isNotEmpty) {
                            _formKey.currentState?.validate();
                          }
                        },
                        decoration: InputDecoration(
                          labelText: _rules.requireStrongPassword
                              ? '密码 *（至少 ${_rules.minPasswordLength} 位，需含字母和数字）'
                              : '密码 *（至少 ${_rules.minPasswordLength} 位）',
                          border: const OutlineInputBorder(),
                          counterText: '',
                          suffixIcon: IconButton(
                            onPressed: _busy
                                ? null
                                : () => setState(
                                    () => _obscurePassword = !_obscurePassword),
                            icon: Icon(
                              _obscurePassword
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _confirmController,
                        obscureText: _obscureConfirm,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.newPassword],
                        enabled: !_busy,
                        maxLength: 64,
                        validator: _validateConfirm,
                        decoration: InputDecoration(
                          labelText: '确认密码 *',
                          border: const OutlineInputBorder(),
                          counterText: '',
                          suffixIcon: IconButton(
                            onPressed: _busy
                                ? null
                                : () => setState(
                                    () => _obscureConfirm = !_obscureConfirm),
                            icon: Icon(
                              _obscureConfirm
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.email],
                        enabled: !_busy,
                        maxLength: 120,
                        validator: _validateEmail,
                        decoration: InputDecoration(
                          labelText: _rules.requireEmail ? '邮箱 *' : '邮箱（选填）',
                          hintText: '用于找回账号与站点通知',
                          border: const OutlineInputBorder(),
                          counterText: '',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _displayNameController,
                        textInputAction: TextInputAction.done,
                        enabled: !_busy,
                        maxLength: 40,
                        onFieldSubmitted: (_) {
                          if (!_busy) _submit();
                        },
                        decoration: const InputDecoration(
                          labelText: '昵称（选填）',
                          hintText: '展示在排行榜与评论中',
                          border: OutlineInputBorder(),
                          counterText: '',
                        ),
                      ),
                      if (_errorText != null) ...[
                        const SizedBox(height: 10),
                        Text(
                          _errorText!,
                          style: TextStyle(
                            color: theme.colorScheme.error,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
      ),
      actions: [
        TextButton(
          onPressed: _busy ? null : () => Navigator.of(context).pop(),
          child: const Text('取消'),
        ),
        FilledButton.icon(
          onPressed: (_busy || _rulesLoading) ? null : _submit,
          icon: _busy
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Icon(Icons.person_add_outlined),
          label: const Text('注册并登录'),
        ),
      ],
    );
  }
}
