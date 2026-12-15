import { motion } from 'framer-motion';

// variant: 'primary' | 'ghost' | 'outline'
export default function Button({
  variant = 'primary',
  type = 'button',
  disabled,
  children,
  onClick,
  style,
  ...rest
}) {
  const base = {
    fontFamily: 'var(--font-body)',
    fontSize: 15,
    fontWeight: 600,
    padding: '12px 22px',
    borderRadius: 'var(--radius-sm)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    border: '1.5px solid transparent',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  };

  const variants = {
    primary: { background: 'var(--color-primary)', color: '#fff' },
    ghost: {
      background: 'transparent',
      color: 'var(--color-text)',
      border: '1.5px solid var(--color-border)',
    },
    outline: {
      background: 'transparent',
      color: 'var(--color-primary)',
      border: '1.5px solid var(--color-primary)',
    },
  };

  return (
    <motion.button
      type={type}
      aria-busy={disabled && typeof children === 'string' && children.endsWith('\u2026')}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? {} : { scale: 1.03 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      transition={{ duration: 0.15 }}
      style={{ ...base, ...variants[variant], ...style }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
