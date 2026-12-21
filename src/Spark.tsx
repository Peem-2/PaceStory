
type SparkProps = {
  className?: string;
};

export default function Spark({ className }: SparkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      width="1em"
      height="1em"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      style={{ verticalAlign: '-0.12em', flexShrink: 0 }}
    >
      <rect x="45" y="3" width="10" height="94" rx="1.5" />
      <rect x="3" y="45" width="94" height="10" rx="1.5" />
      <rect
        x="45"
        y="3"
        width="10"
        height="94"
        rx="1.5"
        transform="rotate(45 50 50)"
      />
      <rect
        x="45"
        y="3"
        width="10"
        height="94"
        rx="1.5"
        transform="rotate(-45 50 50)"
      />
    </svg>
  );
}