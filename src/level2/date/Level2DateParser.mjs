import { Level1TimeshiftParser } from "../../level1/timeshift/Level1TimeshiftParser.mjs"
import { Level2Timeshift } from "../../level2/timeshift/Level2Timeshift.mjs"
import { Level0Millisecond } from "../../level0/millisecond/index.mjs"
import { Level2Second } from "../../level2/second/Level2Second.mjs"
import { Level2Minute } from "../../level2/minute/Level2Minute.mjs"
import { Level2Hour } from "../../level2/hour/Level2Hour.mjs"
import { Level2Day } from "../../level2/day/Level2Day.mjs"
import { Level2Month } from "../../level2/month/Level2Month.mjs"
import { Level2Year } from "../year/index.mjs"
import { RegExpFormat } from "../../util/regexp/RegExpFormat.mjs"
import { Level2YearParser } from "../year/Level2YearParser.mjs"
import { Level2MonthParser } from "../month/Level2MonthParser.mjs"
import { Level2DayParser } from "../day/Level2DayParser.mjs"
import { Level2HourParser } from "../hour/Level2HourParser.mjs"
import { Level2SecondParser } from "../second/Level2SecondParser.mjs"
import { Level2MinuteParser } from "../minute/Level2MinuteParser.mjs"
import { Level2TimeshiftParser } from "../timeshift/Level2TimeshiftParser.mjs"
import { EDTFParser } from "../../EDTFParser.mjs"
import { Level1DateParser } from "../../level1/date/Level1DateParser.mjs"

/**
 * Parses date strings in the EDTF/ISO-8601 level 2 format.
 *
 * @template Y extends Level1Year
 * @template M extends Level1Month
 * @template D extends Level1Day
 * @template H extends Level1Hour
 * @template M extends Level1Minute
 * @template S extends Level1Second
 * @template Z extends Level1Timeshift
 */
export class Level2DateParser extends EDTFParser {
  /**
   * @readonly
   * @type {string}
   */
  static yearGroup = Level1DateParser.yearGroup

  /**
   * @readonly
   * @type {string}
   */
  static monthGroup = `month`

  /**
   * @readonly
   * @type {string}
   */
  static dayGroup = `day`

  /**
   * @readonly
   * @type {string}
   */
  static hourGroup = `hour`

  /**
   * @readonly
   * @type {string}
   */
  static minuteGroup = `minute`

  /**
   * @readonly
   * @type {string}
   */
  static secondGroup = `second`

  /**
   * @readonly
   * @type {string}
   */
  static millisecondGroup = `millisecond`

  /**
   * @readonly
   * @type {string}
   */
  static timeshiftGroup = `timeshift`

  constructor() {
    super("date", Level2DateParser.format())
  }

  /**
   * @param {string} [prefix] A prefix for the group names, if any.
   * @return string
   */
  static format(prefix = "") {
    return RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.yearGroup), Level2YearParser.format(prefix))
      + RegExpFormat.optionalNonCapturingGroup("-",
        RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.monthGroup), Level2MonthParser.format(prefix)),
        RegExpFormat.optionalNonCapturingGroup("-",
          RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.dayGroup), Level2DayParser.format(prefix)),
          RegExpFormat.optionalNonCapturingGroup("[T ]",
            RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.hourGroup), Level2HourParser.format(prefix)), ":", RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.minuteGroup), Level2MinuteParser.format(prefix)),
            RegExpFormat.optionalNonCapturingGroup(":", RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.secondGroup), Level2SecondParser.format(prefix)),
              RegExpFormat.optionalNonCapturingGroup("[.,]", RegExpFormat.group(RegExpFormat.groupName(prefix, Level2DateParser.millisecondGroup), "\\d+"))),
            RegExpFormat.optionalGroup(RegExpFormat.groupName(prefix, Level2DateParser.timeshiftGroup), Level2TimeshiftParser.format(prefix))
          )
        )
      )
  }

  /**
   * Sets the group qualification of a component: its own, and the one deduced from the next component's.
   *
   * A component with unspecified digits ("XX") is read as the range of its possible values, whose qualifications are those of its bounds:
   * they are copied to the range, so that it tells them as a component does.
   *
   * @param {Level2Component | {start: Level2Component, end: Level2Component}} comp The component to qualify.
   * @param {Level2Component | {start: Level2Component, end: Level2Component}} [next] The component that follows it, if any.
   */
  static qualify(comp, next) {
    const bound = comp.start
    if (bound && comp.end) {
      comp.uncertainComponent = bound.uncertainComponent
      comp.approximateComponent = bound.approximateComponent
      comp.uncertainGroup = bound.uncertain || next?.uncertain || false
      comp.approximateGroup = bound.approximate || next?.approximate || false
      comp.uncertain = comp.uncertainComponent || comp.uncertainGroup
      comp.approximate = comp.approximateComponent || comp.approximateGroup
      for (const b of [comp.start, comp.end]) {
        b.uncertain = comp.uncertainGroup
        b.approximate = comp.approximateGroup
      }
    } else {
      comp.uncertain = comp.uncertain || next?.uncertain || false
      comp.approximate = comp.approximate || next?.approximate || false
    }
  }

  parseGroups(groups) {
    const millisecondStr = groups[Level2DateParser.millisecondGroup]
    const millisecond = millisecondStr ? Level0Millisecond.parseFraction(millisecondStr) : undefined
    const secondStr = groups[Level2DateParser.secondGroup]
    let second
    if (secondStr) {
      second = Level2Second.fromString(secondStr, undefined, new Level2SecondParser())
      Level2DateParser.qualify(second)
    }
    const minuteStr = groups[Level2DateParser.minuteGroup]
    let minute
    if (minuteStr) {
      minute = Level2Minute.fromString(minuteStr, new Level2MinuteParser())
      Level2DateParser.qualify(minute, second)
    }
    const hourStr = groups[Level2DateParser.hourGroup]
    let hour
    if (hourStr) {
      hour = Level2Hour.fromString(hourStr, new Level2HourParser())
      Level2DateParser.qualify(hour, minute)
    }
    const dayStr = groups[Level2DateParser.dayGroup]
    let day
    if (dayStr) {
      day = Level2Day.fromString(dayStr, new Level2DayParser())
      Level2DateParser.qualify(day, hour)
    }
    const monthStr = groups[Level2DateParser.monthGroup]
    let month
    if (monthStr) {
      month = Level2Month.fromString(monthStr, new Level2MonthParser())
      Level2DateParser.qualify(month, day)
    }
    const yearStr = groups[Level2DateParser.yearGroup]
    let year
    if (yearStr) {
      year = Level2Year.fromString(yearStr, undefined, new Level2YearParser())
      Level2DateParser.qualify(year, month)
    }
    const timeshiftStr = groups[Level2DateParser.timeshiftGroup]
    const timeshift = timeshiftStr ? Level2Timeshift.fromString(timeshiftStr, new Level1TimeshiftParser(),
      { year: year?.value, month: month?.value, day: day?.value, hour: hour?.value }) : undefined
    return { year, month, day, hour, minute, second, millisecond, timeshift }
  }
}
