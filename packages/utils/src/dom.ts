import upperFirst from 'lodash-es/upperFirst.js';

export interface ViewportOffsetResult {
    left: number;
    top: number;
    right: number;
    bottom: number;
    rightIncludeBody: number;
    bottomIncludeBody: number;
}

/** 读取元素相对于视口的位置；无法测量时返回 0。 */
export function getBoundingClientRect(element: Element): DOMRect | number {
    if (!element || !element.getBoundingClientRect) {
        return 0;
    }
    return element.getBoundingClientRect();
}

/** 为旧版 className 操作清理首尾空白。 */
function trim(string: string) {
    return (string || '').replace(/^[\s\uFEFF]+|[\s\uFEFF]+$/g, '');
}

/* istanbul ignore next */
/** 检查单个类名；不接受用空格分隔的多个类。 */
export function hasClass(el: Element, cls: string) {
    if (!el || !cls) {
        return false;
    }
    if (cls.indexOf(' ') !== -1) {
        throw new Error('className should not contain space.');
    }
    if (el.classList) {
        return el.classList.contains(cls);
    }
    return (' ' + el.className + ' ').indexOf(' ' + cls + ' ') > -1;
}

/* istanbul ignore next */
/** 批量添加以空格分隔的类，保留元素已有类。 */
export function addClass(el: Element, cls: string) {
    if (!el) {
        return;
    }
    let curClass = el.className;
    const classes = (cls || '').split(' ');

    for (let i = 0, j = classes.length; i < j; i++) {
        const clsName = classes[i];
        if (!clsName) {
            continue;
        }

        if (el.classList) {
            el.classList.add(clsName);
        } else if (!hasClass(el, clsName)) {
            curClass += ' ' + clsName;
        }
    }
    if (!el.classList) {
        el.className = curClass;
    }
}

/* istanbul ignore next */
/** 批量移除指定类，其余类保持不变。 */
export function removeClass(el: Element, cls: string) {
    if (!el || !cls) {
        return;
    }
    const classes = cls.split(' ');
    let curClass = ' ' + el.className + ' ';

    for (let i = 0, j = classes.length; i < j; i++) {
        const clsName = classes[i];
        if (!clsName) {
            continue;
        }

        if (el.classList) {
            el.classList.remove(clsName);
        } else if (hasClass(el, clsName)) {
            curClass = curClass.replace(' ' + clsName + ' ', ' ');
        }
    }
    if (!el.classList) {
        el.className = trim(curClass);
    }
}
/**
 * Get the left and top offset of the current element
 * left: the distance between the leftmost element and the left side of the document
 * top: the distance from the top of the element to the top of the document
 * right: the distance from the far right of the element to the right of the document
 * bottom: the distance from the bottom of the element to the bottom of the document
 * rightIncludeBody: the distance between the leftmost element and the right side of the document
 * bottomIncludeBody: the distance from the bottom of the element to the bottom of the document
 *
 * @description:
 */
export function getViewportOffset(element: Element): ViewportOffsetResult {
    const doc = document.documentElement;

    const docScrollLeft = doc.scrollLeft;
    const docScrollTop = doc.scrollTop;
    const docClientLeft = doc.clientLeft;
    const docClientTop = doc.clientTop;

    const pageXOffset = window.scrollX;
    const pageYOffset = window.scrollY;

    const box = getBoundingClientRect(element);

    const { left: retLeft, top: rectTop, width: rectWidth, height: rectHeight } = box as DOMRect;

    const scrollLeft = (pageXOffset || docScrollLeft) - (docClientLeft || 0);
    const scrollTop = (pageYOffset || docScrollTop) - (docClientTop || 0);
    const offsetLeft = retLeft + pageXOffset;
    const offsetTop = rectTop + pageYOffset;

    const left = offsetLeft - scrollLeft;
    const top = offsetTop - scrollTop;

    const clientWidth = window.document.documentElement.clientWidth;
    const clientHeight = window.document.documentElement.clientHeight;

    const result = {
        left: left,
        top: top,
        right: clientWidth - rectWidth - left,
        bottom: clientHeight - rectHeight - top,
        rightIncludeBody: clientWidth - left,
        bottomIncludeBody: clientHeight - top,
    };
    return result;
}

/** 返回标准 CSS 属性及其兼容前缀，用于对象形式的内联样式。 */
export function hackCss(attr: string, value: string) {
    const prefix: string[] = ['webkit', 'Moz', 'ms', 'OT'];

    const styleObj: Record<string, string> = {};
    prefix.forEach((item) => {
        styleObj[`${item}${upperFirst(attr)}`] = value;
    });
    return {
        ...styleObj,
        [attr]: value,
    };
}

/* istanbul ignore next */
/** 注册冒泡阶段监听器；移除时将同一个处理函数交给 off。 */
export function on(element: EventTarget, event: string, handler: EventListenerOrEventListenerObject): void {
    if (element && event && handler) {
        element.addEventListener(event, handler, false);
    }
}

/* istanbul ignore next */
/** 移除 on 注册的同一目标、事件名和处理函数。 */
export function off(element: EventTarget, event: string, handler: EventListenerOrEventListenerObject): void {
    if (element && event && handler) {
        element.removeEventListener(event, handler, false);
    }
}

/* istanbul ignore next */
/** 只响应下一次事件，触发后由浏览器自动解除监听。 */
export function once(el: HTMLElement, event: string, fn: EventListener): void {
    el.addEventListener(event, fn, { once: true });
}

/** 每帧只处理首次调用，适合合并重复的布局测量。 */
export function useRafThrottle<Context, Args extends unknown[]>(fn: (this: Context, ...args: Args) => void) {
    let frame: number | undefined;
    return function (this: Context, ...args: Args) {
        if (frame !== undefined) {
            return;
        }
        frame = window.requestAnimationFrame(() => {
            frame = undefined;
            fn.apply(this, args);
        });
    };
}
