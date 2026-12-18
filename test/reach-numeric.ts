import { expect, it } from 'vitest';
import {
  array,
  lazy,
  object,
  reach,
  string,
  tuple,
  ValidationError,
} from '../src';
const field = object({ userId: string().required() });

it('resolves numeric object keys in ordinary validation error paths', () => {
  const schema = object({
    venues: lazy(() => object({ 4: field, '04': field, '4a': field })),
  });
  const value = {
    venues: {
      4: { userId: 'a' },
      '04': { userId: 'b' },
      '4a': { userId: 'c' },
    },
  };
  expect(schema.validateSyncAt('venues.4.userId', value)).toBe('a');
  expect(schema.validateSyncAt('venues[4].userId', value)).toBe('a');
  expect(schema.validateSyncAt('venues["4"].userId', value)).toBe('a');
  expect(schema.validateSyncAt('venues.04.userId', value)).toBe('b');
  expect(schema.validateSyncAt('venues.4a.userId', value)).toBe('c');
  expect(reach(schema, 'venues.4.userId', value).type).toBe('string');
  expect(() =>
    schema.validateSyncAt('venues.4.userId', { venues: { 4: {} } }),
  ).toThrow(ValidationError);
  expect(() => schema.validateSyncAt('venues.8.userId', value)).toThrow(
    /schema does not contain the path/,
  );
});

it('preserves array and tuple indexing next to numeric object keys', () => {
  const schema = object({
    people: array(object({ 4: field })),
    pair: tuple([string(), field]),
    regular: array(field),
  });
  const value = {
    people: [{ 4: { userId: 'a' } }],
    pair: ['tuple', { userId: 'b' }],
    regular: [{ userId: 'c' }, , { userId: 'd' }],
  };
  expect(schema.validateSyncAt('people[0].4.userId', value)).toBe('a');
  expect(schema.validateSyncAt('people.0.4.userId', value)).toBe('a');
  expect(schema.validateSyncAt('pair[1].userId', value)).toBe('b');
  expect(schema.validateSyncAt('regular.userId', value)).toBe('c');
  expect(schema.validateSyncAt('regular[2].userId', value)).toBe('d');
  expect(() => schema.validateSyncAt('regular[1].userId', value)).toThrow(
    ValidationError,
  );
  expect(() => schema.validateSyncAt('regular[3].userId', value)).toThrow(
    /no value at that index/,
  );
  expect(() => schema.validateSyncAt('pair.userId', value)).toThrow(
    /cannot implicitly index/,
  );
});
