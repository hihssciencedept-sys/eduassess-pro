import { useEditor, EditorContent } from '@tiptap/react';
import { useEffect } from 'react';
import StarterKit from '@tiptap/starter-kit';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Image from '@tiptap/extension-image';
import { Node, mergeAttributes } from '@tiptap/core';
import { Button } from '@/components/ui/button';
import { 
  Bold, Italic, Strikethrough, Code, List, ListOrdered,
  Quote, Undo, Redo, Superscript as SuperIcon, Subscript as SubIcon,
  ImageIcon, Trash2
} from 'lucide-react';

// Custom ResizableImage extension
const ResizableImage = Node.create({
  name: 'resizableImage',
  
  group: 'block',
  
  atom: true,
  
  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      width: {
        default: null,
      },
      height: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'img[src]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes, {
      class: 'resizable-image max-w-full h-auto rounded-lg cursor-pointer',
      draggable: false,
      style: HTMLAttributes.width ? `width: ${HTMLAttributes.width}px; height: auto;` : '',
    })]
  },

  addNodeView() {
    return ({ node, updateAttributes }) => {
      const container = document.createElement('div');
      container.className = 'image-wrapper relative inline-block group';
      
      const img = document.createElement('img');
      img.src = node.attrs.src;
      img.alt = node.attrs.alt || '';
      img.className = 'resizable-image max-w-full h-auto rounded-lg';
      img.draggable = false;
      
      if (node.attrs.width) {
        img.style.width = `${node.attrs.width}px`;
        img.style.height = 'auto';
      }

      // Create resize handles
      const resizeHandle = document.createElement('div');
      resizeHandle.className = 'resize-handle absolute bottom-0 right-0 w-4 h-4 bg-blue-500 cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity';
      resizeHandle.innerHTML = '↘';
      resizeHandle.style.fontSize = '10px';
      resizeHandle.style.color = 'white';
      resizeHandle.style.textAlign = 'center';
      resizeHandle.style.lineHeight = '16px';

      let isResizing = false;
      let startX = 0;
      let startWidth = 0;

      resizeHandle.addEventListener('mousedown', (e) => {
        isResizing = true;
        startX = e.clientX;
        startWidth = img.offsetWidth;
        e.preventDefault();
        document.body.style.cursor = 'se-resize';
      });

      document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        
        const deltaX = e.clientX - startX;
        const newWidth = Math.max(100, Math.min(800, startWidth + deltaX));
        
        img.style.width = `${newWidth}px`;
        img.style.height = 'auto';
        
        updateAttributes({
          width: newWidth,
        });
      });

      document.addEventListener('mouseup', () => {
        if (isResizing) {
          isResizing = false;
          document.body.style.cursor = 'default';
        }
      });

      container.appendChild(img);
      container.appendChild(resizeHandle);
      
      return {
        dom: container,
      };
    }
  },

  addCommands() {
    return {
      setResizableImage: (options: { src: string; alt?: string; width?: number }) => ({ commands }: any) => {
        return commands.insertContent({
          type: this.name,
          attrs: options,
        })
      },
    }
  },
});

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  onImageUpload?: (file: File) => Promise<string>;
  placeholder?: string;
}

export function RichTextEditor({ 
  content, 
  onChange, 
  onImageUpload,
  placeholder = "Enter your question..." 
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Superscript,
      Subscript,
      ResizableImage,
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Update editor content when content prop changes
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [editor, content]);

  const handleImageUpload = async () => {
    if (!onImageUpload) return;
    
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !editor) return;
      
      try {
        const imageUrl = await onImageUpload(file);
        (editor.chain().focus() as any).setResizableImage({ src: imageUrl }).run();
      } catch (error) {
        console.error('Image upload failed:', error);
      }
    };
    
    input.click();
  };

  const handleDeleteImage = () => {
    if (!editor) return;
    
    // Remove the currently selected image
    editor.chain().focus().deleteSelection().run();
  };

  if (!editor) {
    return null;
  }

  return (
    <div className="border border-gray-200 rounded-lg">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 p-2 border-b border-gray-200 bg-gray-50">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive('bold') ? 'bg-gray-200' : ''}
          data-testid="button-bold"
        >
          <Bold className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive('italic') ? 'bg-gray-200' : ''}
          data-testid="button-italic"
        >
          <Italic className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={editor.isActive('strike') ? 'bg-gray-200' : ''}
          data-testid="button-strikethrough"
        >
          <Strikethrough className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={editor.isActive('code') ? 'bg-gray-200' : ''}
          data-testid="button-code"
        >
          <Code className="w-4 h-4" />
        </Button>

        <div className="w-px h-6 bg-gray-300 mx-1" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
          className={editor.isActive('superscript') ? 'bg-gray-200' : ''}
          data-testid="button-superscript"
        >
          <SuperIcon className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleSubscript().run()}
          className={editor.isActive('subscript') ? 'bg-gray-200' : ''}
          data-testid="button-subscript"
        >
          <SubIcon className="w-4 h-4" />
        </Button>

        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'bg-gray-200' : ''}
          data-testid="button-bullet-list"
        >
          <List className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'bg-gray-200' : ''}
          data-testid="button-ordered-list"
        >
          <ListOrdered className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={editor.isActive('blockquote') ? 'bg-gray-200' : ''}
          data-testid="button-blockquote"
        >
          <Quote className="w-4 h-4" />
        </Button>

        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {onImageUpload && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleImageUpload}
              data-testid="button-upload-image"
            >
              <ImageIcon className="w-4 h-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDeleteImage}
              className="text-red-500 hover:text-red-700"
              data-testid="button-delete-image"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </>
        )}

        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          data-testid="button-undo"
        >
          <Undo className="w-4 h-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          data-testid="button-redo"
        >
          <Redo className="w-4 h-4" />
        </Button>
      </div>
      
      {/* Editor Content */}
      <EditorContent 
        editor={editor} 
        className="prose prose-sm max-w-none p-3 min-h-[120px] focus:outline-none"
        data-testid="rich-text-editor-content"
      />
    </div>
  );
}