import { FC, useState, useEffect, useCallback } from 'react';
import { Input, Button } from '@chord-overlay-maker/ui';
import { formatTimeToString, parseTimeString, isValidTimeFormat } from '../../utils/timeFormat';
import { ChevronUp, ChevronDown } from 'lucide-react';

type TimeInputProps = {
  value: number; // Time in seconds
  onChange: (seconds: number) => void;
  className?: string;
  disabled?: boolean;
};

/**
 * TimeInput component provides a specialized input for editing time values.
 * Displays time in mm:ss.ms format with validation and nudge buttons.
 */
export const TimeInput: FC<TimeInputProps> = ({ value, onChange, className, disabled = false }) => {
  const [inputValue, setInputValue] = useState(formatTimeToString(value));
  const [isValid, setIsValid] = useState(true);

  // Update input value when prop value changes
  useEffect(() => {
    setInputValue(formatTimeToString(value));
    setIsValid(true);
  }, [value]);

  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value;
    setInputValue(newValue);

    const isValidFormat = isValidTimeFormat(newValue);
    setIsValid(isValidFormat);

    if (isValidFormat) {
      const seconds = parseTimeString(newValue);
      if (seconds !== null && seconds >= 0) {
        onChange(seconds);
      }
    }
  }, [onChange]);

  const handleBlur = useCallback(() => {
    // If invalid, reset to the current valid value
    if (!isValid) {
      setInputValue(formatTimeToString(value));
      setIsValid(true);
    }
  }, [isValid, value]);

  const nudgeTime = useCallback((delta: number) => {
    const newTime = Math.max(0, value + delta);
    onChange(newTime);
  }, [value, onChange]);

  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      <Input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleBlur}
        disabled={disabled}
        placeholder="mm:ss.ms"
        className={`font-mono text-center w-28 text-xs bg-background/50 border-border/50 ${!isValid ? 'border-destructive' : ''}`}
        aria-label="Time input"
      />
      <div className="flex flex-col">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-4 w-5 p-0 text-xs"
          onClick={() => nudgeTime(0.1)}
          disabled={disabled}
          aria-label="Increase time by 0.1 seconds"
        >
          <ChevronUp className="h-2 w-2" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-4 w-5 p-0 text-xs"
          onClick={() => nudgeTime(-0.1)}
          disabled={disabled}
          aria-label="Decrease time by 0.1 seconds"
        >
          <ChevronDown className="h-2 w-2" />
        </Button>
      </div>
    </div>
  );
};
