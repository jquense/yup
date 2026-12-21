const isDate = (value: any): value is Date =>
  typeof value === 'object' &&
  Object.prototype.toString.call(value) === '[object Date]' &&
  typeof value.getTime === 'function';

export default isDate;
