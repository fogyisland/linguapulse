import 'lesson_item.dart';

/// Pure analytics for the weekly learning report. No Flutter dependencies so
/// the rules stay unit-testable.
///
/// All comparisons are "this week vs last week" over the same weekday window,
/// computed from the client's optimistic XP log (`activityByDate`), which the
/// cloud also tracks.
class DayActivity {
  const DayActivity({required this.date, required this.xp});

  final DateTime date;
  final int xp;

  /// A padding cell used to align weekday columns in month grids.
  static DayActivity empty() => DayActivity(
        date: DateTime(1970),
        xp: -1,
      );
}

class WeeklyReport {
  const WeeklyReport({
    required this.thisWeekXp,
    required this.lastWeekXp,
    required this.activeDaysThisWeek,
    required this.activeDaysLastWeek,
    required this.goalDaysThisWeek,
    required this.bestDay,
    required this.trend,
    required this.changePercent,
    required this.days,
  });

  final int thisWeekXp;
  final int lastWeekXp;
  final int activeDaysThisWeek;
  final int activeDaysLastWeek;
  final int goalDaysThisWeek;

  /// Highest-XP day this week (null when nothing was trained).
  final DayActivity? bestDay;

  /// 'up' when this week beats last week, 'down' when it drops, 'flat' when
  /// equal (or when there is no last-week data to compare).
  final String trend;

  /// Percent change vs last week; null when last week had no activity.
  final int? changePercent;

  /// This week's days, oldest first (for the mini bar chart).
  final List<DayActivity> days;

  bool get hasAnyActivity => thisWeekXp > 0 || lastWeekXp > 0;

  /// One-line takeaway for the report card.
  String get takeaway {
    if (!hasAnyActivity) return '还没有训练记录，从今日一练开始吧。';
    switch (trend) {
      case 'up':
        return '比上周多 $changePercent%，势头很好，保持住。';
      case 'down':
        return '比上周少 $changePercent%，用一次复习找回节奏。';
      default:
        return '与上周持平，稳定就是胜利。';
    }
  }
}

/// Builds the weekly report from the activity log.
WeeklyReport buildWeeklyReport({
  required Map<String, int> activityByDate,
  required int dailyGoalXp,
  required DateTime now,
}) {
  DateTime dayAt(int offset) {
    final today = DateTime(now.year, now.month, now.day);
    return today.subtract(Duration(days: offset));
  }

  String key(DateTime d) => UserProgress.formatDate(d);

  List<DayActivity> week(int startOffset) => List.generate(
        7,
        (i) {
          // Oldest first: i == 0 is the furthest day back, i == 6 is today
          // (for the current week).
          final date = dayAt(startOffset + 6 - i);
          return DayActivity(
            date: date,
            xp: activityByDate[key(date)] ?? 0,
          );
        },
        growable: false,
      );

  final thisWeek = week(0); // 6 days ago .. today
  final lastWeek = week(7); // 13 days ago .. 7 days ago

  final thisWeekXp = thisWeek.fold<int>(0, (a, d) => a + d.xp);
  final lastWeekXp = lastWeek.fold<int>(0, (a, d) => a + d.xp);
  final activeDaysThisWeek = thisWeek.where((d) => d.xp > 0).length;
  final activeDaysLastWeek = lastWeek.where((d) => d.xp > 0).length;
  final goalDaysThisWeek =
      thisWeek.where((d) => d.xp >= dailyGoalXp && dailyGoalXp > 0).length;

  DayActivity? bestDay;
  for (final d in thisWeek) {
    if (d.xp <= 0) continue;
    if (bestDay == null || d.xp > bestDay.xp) bestDay = d;
  }

  final String trend;
  final int? changePercent;
  if (lastWeekXp == 0 || thisWeekXp == lastWeekXp) {
    trend = thisWeekXp == 0 && lastWeekXp == 0 ? 'flat' : 'flat';
    changePercent = lastWeekXp == 0 ? null : 0;
    if (lastWeekXp > 0 && thisWeekXp == lastWeekXp) {
      // fall through: equal counts as flat with 0%.
    }
    if (lastWeekXp == 0 && thisWeekXp > 0) {
      // No baseline to compare with — still call it flat but no percent.
    }
  } else if (thisWeekXp > lastWeekXp) {
    trend = 'up';
    changePercent = (((thisWeekXp - lastWeekXp) / lastWeekXp) * 100).round();
  } else {
    trend = 'down';
    changePercent = (((lastWeekXp - thisWeekXp) / lastWeekXp) * 100).round();
  }

  return WeeklyReport(
    thisWeekXp: thisWeekXp,
    lastWeekXp: lastWeekXp,
    activeDaysThisWeek: activeDaysThisWeek,
    activeDaysLastWeek: activeDaysLastWeek,
    goalDaysThisWeek: goalDaysThisWeek,
    bestDay: bestDay,
    trend: trend,
    changePercent: changePercent,
    days: thisWeek,
  );
}

/// Monthly (30-day) activity grid for the heatmap month view.
/// Returns rows of 7-day columns, oldest first, Monday-aligned per row start.
List<List<DayActivity>> buildMonthGrid({
  required Map<String, int> activityByDate,
  required DateTime now,
  int days = 30,
}) {
  final today = DateTime(now.year, now.month, now.day);
  final cells = List.generate(days, (i) {
    final date = today.subtract(Duration(days: days - 1 - i));
    return DayActivity(
      date: date,
      xp: activityByDate[UserProgress.formatDate(date)] ?? 0,
    );
  });

  // Pad the first row so columns align by weekday (Mon..Sun).
  final firstWeekday = cells.first.date.weekday - 1; // 0 = Monday
  final grid = <List<DayActivity>>[];
  var row = List<DayActivity>.filled(
      firstWeekday, DayActivity.empty(),
      growable: true);
  for (final cell in cells) {
    row.add(cell);
    if (row.length == 7) {
      grid.add(row);
      row = <DayActivity>[];
    }
  }
  if (row.isNotEmpty) {
    while (row.length < 7) {
      row.add(DayActivity.empty());
    }
    grid.add(row);
  }
  return grid;
}
