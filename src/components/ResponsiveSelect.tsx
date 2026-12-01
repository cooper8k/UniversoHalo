import { useEffect, useRef } from "react";
import styles from "./ResponsiveSelect.module.css";

interface ResponsiveSelectProps {
    label: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
}

export default function ResponsiveSelect({
    label,
    value,
    options,
    onChange,
}: ResponsiveSelectProps) {
    const dropdownRef = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        const closeOnOutsideClick = (event: PointerEvent) => {
            if (
                event.target instanceof Node &&
                !dropdownRef.current?.contains(event.target)
            ) {
                if (dropdownRef.current) dropdownRef.current.open = false;
            }
        };

        document.addEventListener("pointerdown", closeOnOutsideClick);
        return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
    }, []);

    const selectedOption = options.find((option) => option.value === value);

    return (
        <details className={styles.dropdown} ref={dropdownRef}>
            <summary className={styles.trigger} aria-label={label}>
                <span>{selectedOption?.label ?? value}</span>
            </summary>
            <div className={styles.options} aria-label={label}>
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        className={styles.option}
                        aria-current={option.value === value ? "true" : undefined}
                        onClick={() => {
                            onChange(option.value);
                            if (dropdownRef.current) dropdownRef.current.open = false;
                        }}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </details>
    );
}
