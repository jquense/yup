export default function didCastValueChange(input: unknown, output: unknown) {
  // Preserve strict inequality (including NaN) while distinguishing signed zero.
  return input !== output || (input === 0 && !Object.is(input, output));
}
