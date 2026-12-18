"use client";

import type { InputHTMLAttributes } from "react";
import { useForm } from "@/context/FormContext";

type FormFieldProps = {
  name: string;
  label: string;
  type?: InputHTMLAttributes<HTMLInputElement>["type"];
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
};

export default function FormField({
  name,
  label,
  type = "text",
  autoComplete,
  required = false,
  minLength,
}: FormFieldProps) {
  const { values, errors, handleChange, handleBlur } = useForm();
  const value = values[name];
  const fieldValue = typeof value === "string" || typeof value === "number" ? value : "";
  const error = errors[name];

  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={fieldValue}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        onChange={(event) => {
          const nextValue =
            type === "number"
              ? event.target.value === ""
                ? ""
                : Number(event.target.value)
              : event.target.value;
          handleChange(name, nextValue);
        }}
        onBlur={() => handleBlur(name)}
        className={`w-full rounded-md border px-3 py-2 ${
          error ? "border-red-500" : "border-gray-300"
        }`}
      />
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
