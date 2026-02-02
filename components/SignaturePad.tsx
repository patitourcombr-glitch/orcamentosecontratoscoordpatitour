import React, { useRef, useEffect, useState } from 'react';
import { Eraser } from 'lucide-react';

interface SignaturePadProps {
  onSave: (data: string | null) => void;
  initialData: string | null;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ onSave, initialData }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(!initialData);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas && initialData) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
        };
        img.src = initialData;
      }
    }
  }, [initialData]);

  // Função auxiliar para obter as coordenadas corretas (mouse ou touch)
  // considerando o redimensionamento do CSS (escala)
  const getCoordinates = (event: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width; // Fator de escala horizontal
    const scaleY = canvas.height / rect.height; // Fator de escala vertical

    let clientX, clientY;

    if ('touches' in event && event.touches.length > 0) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
    } else if ('clientX' in event) {
      clientX = (event as React.MouseEvent).clientX;
      clientY = (event as React.MouseEvent).clientY;
    } else {
      return { x: 0, y: 0 };
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    // Impede scroll em dispositivos touch se o navegador não respeitar touch-action via CSS
    if (e.type === 'touchstart') {
      // e.preventDefault(); // Não usar preventDefault aqui para permitir clique, o CSS touch-action cuida do resto
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setIsEmpty(false);
    
    const { x, y } = getCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round'; // Suaviza as curvas
    ctx.strokeStyle = '#000';
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Previne comportamento padrão (scroll) ao arrastar
    // if (e.cancelable) e.preventDefault(); 

    const { x, y } = getCoordinates(e);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      const canvas = canvasRef.current;
      if (canvas) {
        onSave(canvas.toDataURL());
      }
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setIsEmpty(true);
      onSave(null);
    }
  };

  return (
    <div className="border rounded-lg p-2 bg-gray-50 touch-none"> {/* touch-none previne zoom/scroll no container */}
      <div className="text-xs text-gray-500 mb-2">Assine no quadro abaixo:</div>
      <canvas
        ref={canvasRef}
        width={600} // Aumentei a resolução interna para ficar mais nítido
        height={250}
        style={{ touchAction: 'none' }} // ESSENCIAL: Impede que a tela role enquanto desenha
        className="border border-gray-300 bg-white cursor-crosshair w-full h-auto max-w-full block"
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={endDrawing}
        onMouseLeave={endDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={endDrawing}
      />
      <div className="flex justify-end mt-2">
        <button 
          onClick={clear}
          className="text-xs flex items-center gap-1 text-red-600 hover:text-red-800"
          type="button"
        >
          <Eraser size={14} /> Limpar
        </button>
      </div>
    </div>
  );
};