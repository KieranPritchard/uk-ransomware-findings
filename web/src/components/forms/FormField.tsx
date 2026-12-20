'use client';

import React, { forwardRef, useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../../theme/ThemeProvider';
import { errorClass, fieldClass, labelClass } from '../../internal/field';
import { useForm } from '../../context/FormContext';

export interface FormFieldProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'name' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'onBlur'
> {
    name: string;
    label: string;
    type?: React.HTMLInputTypeAttribute;
}

const FormField = forwardRef<HTMLInputElement, FormFieldProps>(function FormField(
    {
        name,
        label,
        type = 'text',
        id,
        className = '',
        ...props
    },
    ref,
) {
    const { a } = useTheme();
    const { values, errors, handleChange, handleBlur } = useForm<Record<string, unknown>>();
    const autoId = useId();
    const inputId = id ?? autoId;
    const errorId = `${inputId}-error`;
    const error = errors[name];
    const fieldValue = typeof values[name] === 'string' || typeof values[name] === 'number'
        ? values[name]
        : '';

    return (
        <div className="mb-4 flex flex-col space-y-1.5">
            <label htmlFor={inputId} className={labelClass}>{label}</label>
            <input
                {...props}
                ref={ref}
                id={inputId}
                name={name}
                type={type}
                value={fieldValue}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => {
                    const inputValue = event.currentTarget.value;
                    const nextValue = type === 'number'
                        ? (inputValue === '' ? undefined : Number(inputValue))
                        : inputValue;
                    handleChange(name, nextValue);
                }}
                onBlur={() => handleBlur(name)}
                className={`${fieldClass(error, a)} ${className}`}
            />
            <AnimatePresence initial={false}>
                {error && (
                    <motion.span
                        key={errorId}
                        id={errorId}
                        role="alert"
                        initial={{ opacity: 0, height: 0, y: -4 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className={`${errorClass} overflow-hidden`}
                    >
                        {error}
                    </motion.span>
                )}
            </AnimatePresence>
        </div>
    );
});

export default FormField;