import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: "sm" | "default" | "lg";
  isError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { className = "", type = "text", inputSize = "lg", isError = false, disabled, ...props },
    ref
  ) => {
    const sizeStyles = {
      sm: "h-9 px-3 text-base sm:text-[13px] rounded-lg",
      default: "h-11 px-3.5 text-base sm:text-sm rounded-[10px]",
      lg: "h-12 px-4 text-base sm:text-[15px] rounded-[10px]",
    };

    const errorStyles = isError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 text-rose-900"
      : "border-[#CBD5E1] focus:border-[#3B82F6] focus:ring-[#3B82F6]/25 text-[#0F172A]";

    return (
      <input
        type={type}
        ref={ref}
        disabled={disabled}
        className={`w-full border bg-white placeholder:text-slate-500 focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 transition-all duration-160 ${sizeStyles[inputSize]} ${errorStyles} ${className}`}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
