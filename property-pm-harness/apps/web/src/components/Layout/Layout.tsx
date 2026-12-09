import { Outlet } from "react-router-dom";
import { Nav } from "./Nav";
import { List } from "./List";
import { Detail } from "./Detail";
import { useState, useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function Layout() {
  const [navWidth, setNavWidth] = useState(230);
  const [listWidth, setListWidth] = useState(380);
  const [isNavResizing, setIsNavResizing] = useState(false);
  const [isListResizing, setIsListResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleNavMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsNavResizing(true);
  }, []);

  const handleListMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsListResizing(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isNavResizing) {
      const newWidth = Math.max(200, Math.min(300, e.clientX));
      setNavWidth(newWidth);
    }
    if (isListResizing && containerRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const newWidth = Math.max(300, Math.min(500, e.clientX - containerRect.left - navWidth - 8));
      setListWidth(newWidth);
    }
  }, [isNavResizing, isListResizing, navWidth]);

  const handleMouseUp = useCallback(() => {
    setIsNavResizing(false);
    setIsListResizing(false);
  }, []);

  useEffect(() => {
    if (isNavResizing || isListResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isNavResizing, isListResizing, handleMouseMove, handleMouseUp]);

  return (
    <div className={cn("min-h-screen bg-bg flex")} ref={containerRef}>
      <Nav width={navWidth} />
      <div 
        className={cn("w-1 h-full bg-line cursor-col-resize select-none", isNavResizing && "bg-brand")}
        onMouseDown={handleNavMouseDown}
        style={{ width: isNavResizing ? '2px' : '1px' }}
        role="separator"
        aria-label="Resize navigation"
        tabIndex={0}
      />
      <div 
        className="flex-1 flex min-w-0"
        style={{ marginLeft: navWidth }}
      >
        <div className="flex flex-col flex-1 min-w-0" style={{ width: listWidth }}>
          <div 
            className={cn("w-full h-full bg-white border-r border-line flex flex-col", isListResizing && "border-brand")}
            style={{ width: listWidth }}
          >
            <div className="p-4 lg:p-6 xl:p-8 flex-1 overflow-auto">
              <Outlet />
            </div>
          </div>
          <div 
            className={cn("w-1 h-full bg-line cursor-col-resize select-none flex-shrink-0", isListResizing && "bg-brand")}
            onMouseDown={handleListMouseDown}
            style={{ width: isListResizing ? '2px' : '1px' }}
            role="separator"
            aria-label="Resize list panel"
            tabIndex={0}
          />
        </div>
        <Detail 
          title="詳細" 
          description="項目を選択して詳細を表示" 
          className="flex-1 min-w-0" 
          style={{ marginLeft: navWidth + listWidth + 2 }}
        >
          <div className="text-center py-12 text-text-tertiary">
            リストから項目を選択してください
          </div>
        </Detail>
      </div>
    </div>
  );
}