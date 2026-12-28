/** WhatsApp brand mark icon matching the XIcon props interface. */
export default function WhatsAppIcon({
  size = 24,
  color = 'currentColor',
  style = {},
}: {
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      style={style}
      aria-hidden="true"
    >
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.739-1.456L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.578 3.88 14.102 2.855 11.5 2.853c-5.438 0-9.863 4.37-9.867 9.8-.001 2.128.561 4.21 1.63 6.026l-.991 3.623 3.734-.949z" />
    </svg>
  );
}
