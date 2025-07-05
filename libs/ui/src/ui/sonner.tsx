import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      style={
        {
          "--normal-bg": "rgba(255, 255, 255, 0.03)",
          "--normal-text": "#E5E5E5",
          "--normal-border": "rgba(255, 255, 255, 0.15)",
          "--success-bg": "#16E865",
          "--success-text": "#141414",
          "--success-border": "#16E865",
          "--error-bg": "rgba(255, 255, 255, 0.03)",
          "--error-text": "#E5E5E5",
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

// TwangerWang branded toast helpers
export const twangToast = {
  success: (message = "That's TwangerWang!") => {
    // Using default sonner success with custom styling
    return message;
  },
  error: (message = "Wang-dang-it! Something went wrong.") => {
    // Using default sonner error with custom styling
    return message;
  },
};

export { Toaster }
