import {
  createContext,
  ForwardedRef,
  forwardRef,
  ReactNode,
  Ref,
  RefObject,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import {
  StyleProp,
  Text,
  TextInputInstance,
  TextInputProps,
  TextStyle,
  View,
} from "react-native";
import { mergeRefs } from "./utils";
import { useController, useFormContext } from "react-hook-form";
import MaskInput, { Mask, MaskArray } from "react-native-mask-input";

export interface EvervaultInputContextValue {
  validationMode: "onChange" | "onBlur" | "onTouched" | "all";
  autoProgress?: boolean;
}

export const EvervaultInputContext = createContext<EvervaultInputContextValue>({
  validationMode: "all",
});

export interface FocusTarget {
  focus(): void;
}

export interface FocusOrderContextValue {
  // Moves focus to the field after this input's, in the card's order.
  next(): void;
  // The id of the input holding focus, as its focus and blur events tell it.
  focused: { current: string | null };
}

export const FocusOrderContext = createContext<FocusOrderContextValue>({
  next: () => {},
  focused: { current: null },
});

export type EvervaultInput = Pick<
  TextInputInstance,
  | "isFocused"
  | "focus"
  | "blur"
  | "clear"
  | "measure"
  | "measureInWindow"
  | "measureLayout"
>;

function useForwardedInputRef(
  ref: ForwardedRef<EvervaultInput>
): RefObject<TextInputInstance | null> {
  const inputRef = useRef<TextInputInstance>(null);

  useImperativeHandle<EvervaultInput, EvervaultInput>(
    ref,
    useCallback(
      () => ({
        isFocused() {
          return inputRef.current?.isFocused() ?? false;
        },
        focus() {
          inputRef.current?.focus();
        },
        blur() {
          inputRef.current?.blur();
        },
        clear() {
          inputRef.current?.clear();
        },
        measure(callback) {
          inputRef.current?.measure(callback);
        },
        measureInWindow(callback) {
          inputRef.current?.measureInWindow(callback);
        },
        measureLayout(relativeToNativeComponentRef, onSuccess, onFail) {
          inputRef.current?.measureLayout(
            relativeToNativeComponentRef,
            onSuccess,
            onFail
          );
        },
      }),
      [inputRef]
    )
  );

  return inputRef;
}

export interface BaseEvervaultInputProps
  extends Omit<
    TextInputProps,
    "onChange" | "onChangeText" | "value" | "defaultValue"
  > {
  /**
   * Text rendered above the field, also read out as its accessibility label.
   */
  label?: string;

  /**
   * The style of the `label` text.
   */
  labelStyle?: StyleProp<TextStyle>;
}

// For the fields that can be full: a fixed length, or a `maxLength`.
export interface AutoProgressProps {
  /**
   * Whether to move focus to the next field once this one is filled. Overrides
   * the card's `autoProgress` for this field.
   */
  autoProgress?: boolean;
}

export function mask(format: string): MaskArray {
  const maskArray: MaskArray = [];

  let isObfuscated = false;
  format.split("").forEach((char) => {
    if (char === "[") {
      isObfuscated = true;
      return;
    } else if (char === "]") {
      isObfuscated = false;
      return;
    }

    let value: string | RegExp | [RegExp] = char;
    if (char === "9") {
      value = isObfuscated ? [/\d/] : /\d/;
    }
    maskArray.push(value);
  });

  return maskArray;
}

// Full when every mask slot is typed, or, without a mask, at the limit.
function isFilled(
  mask: Mask | undefined,
  limit: number | undefined,
  typed: string
) {
  if (!mask) return limit !== undefined && typed.length >= limit;

  const slots = (typeof mask === "function" ? mask(typed) : mask).filter(
    (slot) => typeof slot !== "string"
  ).length;

  return typed.length === slots;
}

function getMaskLength(mask: Mask | undefined, value?: string) {
  if (!mask) {
    return undefined;
  } else if (typeof mask === "function") {
    return mask(value).length;
  } else {
    return mask.length;
  }
}

export interface EvervaultInputProps<Values extends Record<string, unknown>>
  extends BaseEvervaultInputProps,
    AutoProgressProps {
  name: keyof Values;
  mask?: Mask;
  obfuscateValue?: boolean | string;
  // For inputs that show and edit part of a stored value, like the expiry halves.
  read?(stored: string): string;
  write?(typed: string, stored: string): string;
  // The longest value an input without a mask takes.
  limit?: number;
  // Whether the input is full, from the text it shows; by default when the
  // mask or the limit is.
  isFull?(shown: string): boolean;
  // Whether leaving the input should validate it, given where focus went;
  // validates by default.
  checksOnBlur?(stored: string, focused: string | null): boolean;
}

export const EvervaultInput = forwardRef<
  EvervaultInput,
  EvervaultInputProps<Record<string, unknown>>
>(function EvervaultInput(
  {
    name,
    mask,
    obfuscateValue,
    read,
    write,
    limit,
    isFull,
    checksOnBlur,
    label,
    labelStyle,
    autoProgress,
    ...props
  },
  ref
) {
  const { validationMode, autoProgress: cardAutoProgress } = useContext(
    EvervaultInputContext
  );
  const focusOrder = useContext(FocusOrderContext);

  const inputRef = useForwardedInputRef(ref);

  const methods = useFormContext();

  const { field, fieldState } = useController({
    control: methods.control,
    name,
    shouldUnregister: true,
  });

  const obfuscationCharacter = useMemo(() => {
    if (typeof obfuscateValue === "string") {
      return obfuscateValue;
    } else {
      return "•";
    }
  }, [obfuscateValue]);

  const value = read ? read(field.value ?? "") : field.value;
  const id = props.id ?? String(field.name);

  const pendingCheck = useRef<number | undefined>(undefined);

  useEffect(() => () => cancelAnimationFrame(pendingCheck.current ?? 0), []);

  const check = () => {
    const shouldValidate =
      validationMode === "onBlur" ||
      validationMode === "onTouched" ||
      validationMode === "all";
    methods.setValue(field.name, methods.getValues(field.name), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate,
    });
  };

  const input = (
    <MaskInput
      // Overridable props
      id={field.name}
      accessibilityLabel={label}
      {...props}
      // Strict props
      ref={mergeRefs(inputRef, field.ref)}
      editable={!field.disabled && (props.editable ?? true)}
      onFocus={(evt) => {
        focusOrder.focused.current = id;
        props.onFocus?.(evt);
      }}
      onBlur={(evt) => {
        if (focusOrder.focused.current === id)
          focusOrder.focused.current = null;

        if (!checksOnBlur) {
          check();
          props.onBlur?.(evt);
          return;
        }

        // The input focus moves to is focused only after this one blurs.
        cancelAnimationFrame(pendingCheck.current ?? 0);
        pendingCheck.current = requestAnimationFrame(() => {
          const stored = methods.getValues(field.name) ?? "";
          if (checksOnBlur(stored, focusOrder.focused.current)) check();
        });
        props.onBlur?.(evt);
      }}
      mask={mask}
      maxLength={getMaskLength(mask, value) ?? limit}
      maskAutoComplete={!!mask}
      obfuscationCharacter={obfuscationCharacter}
      showObfuscatedValue={!!obfuscateValue}
      value={value}
      onChangeText={(masked, unmasked) => {
        const stored = write ? write(unmasked, field.value ?? "") : unmasked;
        const shouldValidate =
          (validationMode === "onTouched" && fieldState.isTouched) ||
          ((validationMode === "onChange" || validationMode === "all") &&
            (!!fieldState.error || fieldState.isTouched));
        methods.setValue(field.name, stored, {
          shouldDirty: true,
          shouldValidate,
        });

        const advances = autoProgress ?? cardAutoProgress;
        const full = isFull
          ? isFull(read ? read(stored) : stored)
          : isFilled(mask, limit, unmasked);
        if (advances && full) {
          focusOrder.next();
        }
      }}
      // Remove unwanted props
      defaultValue={undefined}
      onChange={undefined}
    />
  );

  if (!label) return input;

  // The input already reads the label out through accessibilityLabel, so the
  // text is hidden from screen readers.
  return (
    <View>
      <Text
        style={labelStyle}
        accessible={false}
        importantForAccessibility="no"
      >
        {label}
      </Text>
      {input}
    </View>
  );
}) as <Values extends Record<string, unknown>>(
  props: EvervaultInputProps<Values> & { ref?: Ref<EvervaultInput> }
) => ReactNode;
