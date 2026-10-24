/**
 * @interface
 * @typedef {Object} DateRenderer
 * @method render(date: Level0Date): string
 */

/**
 * @implements DateRenderer
 */
export class Level0DateRenderer {
  /**
   * @readonly
   * @type {Level0DateRenderer}
   */
  static instance = new Level0DateRenderer()

  /**
   * @protected
   * @param {Level0Date} date
   * @param {"year"|"month"|"day"|"hour"|"minute"|"second"} name The name of the date component to render.
   * @return {string}
   */
  renderComponent(date, name) {
    const comp = date[name]
    return Level0DateRenderer.isRange(comp) ? Level0DateRenderer.unspecified(comp) + Level0DateRenderer.suffix(comp) : comp.toString()
  }

  /**
   * @param {object} comp A date component.
   * @return {boolean} If the component has unspecified digits ("XX"), and is thus read as the range of its possible values.
   */
  static isRange(comp) {
    return Boolean(comp.start && comp.end) && comp.toString === Object.prototype.toString
  }

  /**
   * @param {{start: Level0Component, end: Level0Component}} range The possible values of a component with unspecified digits.
   * @return {string} The digits of the component, with an X for each unspecified one ("XX" for days 01 to 31, "19XX" for years 1900 to 1999).
   */
  static unspecified(range) {
    const width = range.start.unit.name === "year" ? 4 : 2
    const start = String(range.start.value).padStart(width, "0")
    const end = String(range.end.value).padStart(width, "0")
    let common = 0
    while (common < start.length && start[common] === end[common]) {
      common++
    }
    return start.substring(0, common) + "X".repeat(start.length - common)
  }

  /**
   * @param {{uncertain?: boolean, approximate?: boolean}} range
   * @return {string} The qualification of a range of values, as written after it (unspecified digits are from level 1).
   */
  static suffix(range) {
    return range.uncertain ? range.approximate ? "%" : "?" : range.approximate ? "~" : ""
  }

  /**
   * @protected
   * @param {Level0Date} date
   * @return {string} The seconds, followed by the decimal fraction of the seconds, if any.
   */
  renderSecond(date) {
    return this.renderComponent(date, "second") + (date.millisecond ? "." + date.millisecond.toString() : "")
  }

  /**
   * @param {Level0Date} date
   * @return {string}
   */
  render(date) {
    const dateCompStr = []
    if (date.year) {
      dateCompStr.push(this.renderComponent(date, "year"))
    }
    if (date.month) {
      dateCompStr.push(this.renderComponent(date, "month"))
    }
    if (date.day) {
      dateCompStr.push(this.renderComponent(date, "day"))
    }
    const hourCompStr = []
    if (date.hour) {
      hourCompStr.push(this.renderComponent(date, "hour"))
    }
    if (date.minute) {
      hourCompStr.push(this.renderComponent(date, "minute"))
    }
    if (date.second) {
      hourCompStr.push(this.renderSecond(date))
    }
    const dateStr = dateCompStr.join("-")
    const timeshiftStr = date.timeshift ? date.timeshift.toString() : ""
    const hourStr = hourCompStr.join(":") + timeshiftStr
    return dateStr + (hourStr.length > 0 ? "T" + hourStr : "")
  }
}
