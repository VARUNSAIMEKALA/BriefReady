import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
const styles = cva("btn", { variants: { secondary: { true: "secondary" } } });
export function Button({
  asChild,
  secondary,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  secondary?: boolean;
}) {
  const C = asChild ? Slot : "button";
  return (
    <C
      {...props}
      className={styles({ secondary, className: props.className })}
    />
  );
}
