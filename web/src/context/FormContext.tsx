"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { z } from "zod";

type FormErrors = Record<string, string | undefined>;

export type FormContextValue<T extends Record<string, unknown> = Record<string, unknown>> = {
  values: T;
  errors: FormErrors;
  handleChange: (name: string, value: unknown) => void;
  handleBlur: (name: string) => void;
  validateAll: () =>
    | { valid: true; data: T }
    | { valid: false; data: null };
  setValues: Dispatch<SetStateAction<Record<string, unknown>>>;
};

type UntypedFormContextValue = {
  values: Record<string, unknown>;
  errors: FormErrors;
  handleChange: (name: string, value: unknown) => void;
  handleBlur: (name: string) => void;
  validateAll: () =>
    | { valid: true; data: Record<string, unknown> }
    | { valid: false; data: null };
  setValues: Dispatch<SetStateAction<Record<string, unknown>>>;
};

type FormProviderProps<TSchema extends z.ZodType<Record<string, unknown>>> = {
  children: ReactNode;
  schema: TSchema;
  initialValues?: Record<string, unknown>;
};

const FormContext = createContext<UntypedFormContextValue | null>(null);

export function FormProvider<TSchema extends z.ZodType<Record<string, unknown>>>({
  children,
  schema,
  initialValues = {},
}: FormProviderProps<TSchema>) {
  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});

  function handleChange(name: string, value: unknown) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleBlur(name: string) {
    const result = schema.safeParse(values);
    const message = result.success
      ? undefined
      : result.error.issues.find((issue) => issue.path[0] === name)?.message;
    setErrors((current) => ({ ...current, [name]: message }));
  }

  function validateAll() {
    const result = schema.safeParse(values);
    if (result.success) {
      setErrors({});
      return { valid: true as const, data: result.data };
    }

    const fieldErrors: FormErrors = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (field !== undefined && fieldErrors[String(field)] === undefined) {
        fieldErrors[String(field)] = issue.message;
      }
    }
    setErrors(fieldErrors);
    return { valid: false as const, data: null };
  }

  return (
    <FormContext.Provider value={{ values, errors, handleChange, handleBlur, validateAll, setValues }}>
      {children}
    </FormContext.Provider>
  );
}

export function useForm<T extends Record<string, unknown> = Record<string, unknown>>() {
  const context = useContext(FormContext);
  if (!context) throw new Error("useForm must be used within FormProvider");
  return context as FormContextValue<T>;
}
