// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * ContextMenu — Right-click context menu with nested submenus and keyboard navigation.
 */

import { createElement } from "specifyjs";
import { useState, useEffect, useRef, useCallback } from "specifyjs/hooks";
import { cssVar } from "../../../theme/src/ColorTokens";

export interface ContextMenuItem {
  /** Display label */
  label?: string;
  /** Click handler */
  onClick?: () => void;
  /** Optional icon (rendered as text/emoji) */
  icon?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Render as a divider instead of a menu item */
  divider?: boolean;
  /** Nested submenu items */
  children?: ContextMenuItem[];
}

export interface ContextMenuProps {
  /** Menu item definitions */
  items: ContextMenuItem[];
  /** Trigger area children */
  children?: unknown;
}

interface MenuPosition {
  x: number;
  y: number;
}

/**
 * Submenu renderer — handles a single level of the context menu.
 */
let menuIdCounter = 0;

function MenuList(props: {
  items: ContextMenuItem[];
  position: MenuPosition;
  onClose: () => void;
  depth: number;
  menuId: string;
}) {
  const { items, position, onClose, depth, menuId } = props;
  const [activeIndex, setActiveIndex] = useState(-1);
  const [submenuOpen, setSubmenuOpen] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Keyboard navigation
  useEffect(() => {
    if (!menuRef.current) return;
    menuRef.current.focus();

    const handler = (e: Event) => {
      const ke = e as KeyboardEvent;
      const actionableItems = items
        .map((item, i) => ({ item, i }))
        .filter(({ item }) => !item.divider && !item.disabled);

      if (ke.key === "ArrowDown") {
        ke.preventDefault();
        setActiveIndex((prev: number) => {
          const currentIdx = actionableItems.findIndex(({ i }) => i === prev);
          const nextIdx = (currentIdx + 1) % actionableItems.length;
          return actionableItems[nextIdx].i;
        });
      } else if (ke.key === "ArrowUp") {
        ke.preventDefault();
        setActiveIndex((prev: number) => {
          const currentIdx = actionableItems.findIndex(({ i }) => i === prev);
          const nextIdx =
            currentIdx <= 0 ? actionableItems.length - 1 : currentIdx - 1;
          return actionableItems[nextIdx].i;
        });
      } else if (ke.key === "ArrowRight") {
        if (activeIndex >= 0 && items[activeIndex]?.children) {
          setSubmenuOpen(activeIndex);
        }
      } else if (ke.key === "ArrowLeft") {
        if (depth > 0) onClose();
      } else if (ke.key === "Enter") {
        ke.preventDefault();
        if (activeIndex >= 0) {
          const item = items[activeIndex];
          if (item.children) {
            setSubmenuOpen(activeIndex);
          } else if (!item.disabled && item.onClick) {
            item.onClick();
            onClose();
          }
        }
      } else if (ke.key === "Escape") {
        onClose();
      }
    };

    menuRef.current.addEventListener("keydown", handler);
    const el = menuRef.current;
    return () => el.removeEventListener("keydown", handler);
  }, [items, activeIndex, depth, onClose]);

  const menuStyle: Record<string, string> = {
    position: "fixed",
    left: `${position.x}px`,
    top: `${position.y}px`,
    backgroundColor: cssVar("surface"),
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.15)",
    padding: "4px 0",
    minWidth: "180px",
    zIndex: `${10200 + depth}`,
    outline: "none",
    overflow: "visible",
  };

  const menuElements = items.map((item: ContextMenuItem, index: number) => {
    if (item.divider) {
      return createElement("div", {
        key: `divider-${index}`,
        style: {
          height: "1px",
          backgroundColor: cssVar("border"),
          margin: "4px 0",
        },
      });
    }

    const isActive = activeIndex === index;
    const isDisabled = !!item.disabled;
    const hasChildren = !!(item.children && item.children.length > 0);

    const itemStyle: Record<string, string> = {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "8px 12px",
      fontSize: "14px",
      color: isDisabled ? cssVar("textDisabled") : cssVar("text"),
      cursor: isDisabled ? "default" : "pointer",
      backgroundColor:
        isActive && !isDisabled ? cssVar("hover") : "transparent",
      userSelect: "none",
      position: "relative",
    };

    const handleMouseEnter = () => {
      setActiveIndex(index);
      if (hasChildren) {
        setSubmenuOpen(index);
      } else {
        setSubmenuOpen(null);
      }
    };

    const handleClick = () => {
      if (isDisabled) return;
      if (hasChildren) {
        setSubmenuOpen(index);
        return;
      }
      if (item.onClick) {
        item.onClick();
      }
      onClose();
    };

    const itemChildren: unknown[] = [];
    if (item.icon) {
      itemChildren.push(
        createElement(
          "span",
          { style: { width: "20px", textAlign: "center", flexShrink: "0" } },
          item.icon,
        ),
      );
    }
    itemChildren.push(
      createElement("span", { style: { flex: "1" } }, item.label ?? ""),
    );
    if (hasChildren) {
      itemChildren.push(
        createElement(
          "span",
          {
            style: {
              fontSize: "10px",
              color: cssVar("textDisabled"),
              marginLeft: "8px",
            },
          },
          "\u25B6",
        ),
      );
    }

    const itemElements: unknown[] = [
      createElement(
        "div",
        {
          key: `item-${index}`,
          id: `${menuId}-item-${index}`,
          style: itemStyle,
          onMouseEnter: handleMouseEnter,
          onClick: handleClick,
          role: "menuitem",
          tabIndex: -1,
          "aria-disabled": isDisabled ? "true" : undefined,
          "aria-haspopup": hasChildren ? "menu" : undefined,
          "aria-expanded": hasChildren ? (submenuOpen === index ? "true" : "false") : undefined,
        },
        ...itemChildren,
      ),
    ];

    // Render submenu if open
    if (hasChildren && submenuOpen === index) {
      itemElements.push(
        createElement(MenuList, {
          key: `submenu-${index}`,
          items: item.children!,
          position: { x: position.x + 178, y: position.y + index * 36 },
          onClose: () => setSubmenuOpen(null),
          depth: depth + 1,
          menuId: `${menuId}-sub-${index}`,
        }),
      );
    }

    return createElement(
      "div",
      { key: `wrap-${index}`, style: { position: "relative" } },
      ...itemElements,
    );
  });

  const activeItemId = activeIndex >= 0 ? `${menuId}-item-${activeIndex}` : undefined;

  return createElement(
    "div",
    {
      ref: menuRef,
      style: menuStyle,
      tabIndex: -1,
      role: "menu",
      "aria-activedescendant": activeItemId,
    },
    ...menuElements,
  );
}

export function ContextMenu(props: ContextMenuProps) {
  const { items, children } = props;
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const instanceId = useRef(`ctx-menu-${++menuIdCounter}`);

  const handleContextMenu = useCallback((e: Event) => {
    e.preventDefault();
    const me = e as MouseEvent;
    setMenuPos({ x: me.clientX, y: me.clientY });
  }, []);

  // Keyboard open: Shift+F10 or ContextMenu key (#224)
  const handleKeyDown = useCallback((e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key === "ContextMenu" || (ke.key === "F10" && ke.shiftKey)) {
      ke.preventDefault();
      const el = triggerRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        setMenuPos({ x: rect.left, y: rect.bottom });
      }
    }
  }, []);

  const closeMenu = useCallback(() => {
    setMenuPos(null);
  }, []);

  // Click outside to close — mousedown inside the menu is ignored (#224)
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menuPos) return;
    const handler = (e: Event) => {
      // Don't close if the mousedown is inside any menu (including submenus)
      const target = e.target as Node | null;
      if (target && menuContainerRef.current?.contains(target)) return;
      closeMenu();
    };
    // Delay to avoid closing immediately from the contextmenu event
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handler);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handler);
    };
  }, [menuPos, closeMenu]);

  // Escape to close
  useEffect(() => {
    if (!menuPos) return;
    const handler = (e: Event) => {
      if ((e as KeyboardEvent).key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [menuPos, closeMenu]);

  const triggerStyle: Record<string, string> = {
    display: "contents",
  };

  const elements: unknown[] = [
    createElement(
      "div",
      {
        ref: triggerRef,
        onContextMenu: handleContextMenu,
        onKeyDown: handleKeyDown,
        style: triggerStyle,
        tabIndex: 0,
      },
      children,
    ),
  ];

  if (menuPos) {
    elements.push(
      createElement(
        "div",
        { ref: menuContainerRef },
        createElement(MenuList, {
          items,
          position: menuPos,
          onClose: closeMenu,
          depth: 0,
          menuId: instanceId.current,
        }),
      ),
    );
  }

  return createElement("div", null, ...elements);
}
