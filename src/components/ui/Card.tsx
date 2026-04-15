interface CardProps {
  variant?: 'default' | 'elevated' | 'outlined';
  className?: string;
  children: React.ReactNode;
}

const variants = {
  default: 'bg-white shadow-sm',
  elevated: 'bg-white shadow-md',
  outlined: 'bg-white border border-border',
};

export default function Card({ variant = 'default', className = '', children }: CardProps) {
  return (
    <div className={`rounded-2xl p-6 ${variants[variant]} ${className}`}>
      {children}
    </div>
  );
}
