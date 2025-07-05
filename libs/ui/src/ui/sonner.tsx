import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--success-bg": "#16E865",
          "--success-text": "#141414",
          "--success-border": "#16E865",
          "--error-bg": "var(--background)",
          "--error-text": "var(--foreground)",
          "--error-border": "#D015FF",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          success: "font-display font-semibold",
          error: "font-display font-semibold border-2",
        },
      }}
      {...props}
    />
  )
}

// Twangerwang branded toast helpers
export const twangToast = {
  success: (message = "That's Twangerwang!") => {
    // Using default sonner success with custom styling
    return message;
  },
  error: (message = "Wang-dang-it! Something went wrong.") => {
    // Using default sonner error with custom styling
    return message;
  },
};

export { Toaster }
