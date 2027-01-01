import { describe, it, expect, beforeEach, vi } from 'vitest';
import { array, lazy, object, mixed, ValidationError } from '../src';

describe('lazy', function () {
  it('should throw on a non-schema value', () => {
    // @ts-expect-error testing incorrect usage
    expect(() => lazy(() => undefined).validateSync(undefined)).toThrowError();
  });

  it('should report deeply nested recursive input as a validation error', async () => {
    const node: any = array().of(lazy(() => node));
    let value: any = [];
    for (let i = 0; i < 500; i++) value = [value];

    await expect(node.isValid(value)).resolves.toBe(false);
    await expect(node.validate(value)).rejects.toBeInstanceOf(ValidationError);
    expect(() => node.validateSync(value)).toThrowError(ValidationError);
    expect(node.isValidSync(value)).toBe(false);
  });

  it('should not convert other RangeErrors into validation errors', async () => {
    const schema = mixed().test('boom', 'boom', () => {
      throw new RangeError('invalid range');
    });

    await expect(schema.validate(1)).rejects.toBeInstanceOf(RangeError);
    expect(() => schema.validateSync(1)).toThrowError(RangeError);
  });

  describe('mapper', () => {
    const value = 1;
    let mapper: any;

    beforeEach(() => {
      mapper = vi.fn(() => mixed());
    });

    it('should call with value', () => {
      lazy(mapper).validate(value);
      expect(mapper).toHaveBeenCalledWith(value, expect.any(Object));
    });

    it('should call with context', () => {
      const context = {
        a: 1,
      };
      let options = { context };
      lazy(mapper).validate(value, options);
      expect(mapper).toHaveBeenCalledWith(value, options);
    });

    it('should call with context when nested: #1799', () => {
      let context = { a: 1 };
      let value = { lazy: 1 };
      let options = { context };

      object({
        lazy: lazy(mapper),
      }).validate(value, options);

      lazy(mapper).validate(value, options);
      expect(mapper).toHaveBeenCalledWith(value, options);
    });

    it('should allow meta', () => {
      const meta = { a: 1 };
      const schema = lazy(mapper).meta(meta);

      expect(schema.meta()).toEqual(meta);

      expect(schema.meta({ added: true })).not.toEqual(schema.meta());

      expect(schema.meta({ added: true }).meta()).toEqual({
        a: 1,
        added: true,
      });
    });

    it('should allow throwing validation error in builder', async () => {
      const schema = lazy(() => {
        throw new ValidationError('oops');
      });

      await expect(schema.validate(value)).rejects.toThrowError('oops');
      await expect(schema.isValid(value)).resolves.toEqual(false);

      expect(() => schema.validateSync(value)).toThrowError('oops');

      const schema2 = lazy(() => {
        throw new Error('error');
      });
      // none validation errors are thrown sync to maintain back compat
      expect(() => schema2.validate(value)).toThrowError('error');
      expect(() => schema2.isValid(value)).toThrowError('error');
    });
  });
});
