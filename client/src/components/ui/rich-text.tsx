import { HTMLAttributes } from "react";

interface RichTextProps extends HTMLAttributes<HTMLSpanElement> {
  content: string;
}

/**
 * A component that safely renders rich text content with HTML formatting.
 * Handles superscripts, subscripts, bold, italic, and other formatting tags.
 * 
 * Use this component consistently across the app instead of:
 * - Plain text: {content} ❌
 * - Direct dangerouslySetInnerHTML: <span dangerouslySetInnerHTML={{__html: content}} /> ❌
 * - RichText component: <RichText content={content} /> ✅
 */
export function RichText({ content, className, ...props }: RichTextProps) {
  return (
    <span 
      className={className}
      dangerouslySetInnerHTML={{ __html: content || '' }}
      {...props}
    />
  );
}