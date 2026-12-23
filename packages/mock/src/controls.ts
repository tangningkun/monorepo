export const priorities = [
    { value: 0, label: '普通', labelEn: 'Normal' },
    { value: 1, label: '优先', labelEn: 'High' },
    { value: 2, label: '已归档', labelEn: 'Archived', disabled: true },
    { value: 3, label: '紧急', labelEn: 'Urgent' },
];

export const members = [
    { value: 0, label: '林知夏' },
    { value: '0', label: '周远' },
    { value: 'chen', label: '陈一帆' },
    { value: 'gu', label: '顾清' },
];

export const departments = [
    {
        value: 'product',
        label: '产品设计部',
        labelEn: 'Product & Design',
        children: [
            { value: 'pm', label: '产品组', labelEn: 'Product' },
            { value: 'design', label: '设计组', labelEn: 'Design' },
        ],
    },
    {
        value: 'engineering',
        label: '技术研发部',
        labelEn: 'Engineering',
        children: [
            { value: 'web', label: '前端组', labelEn: 'Frontend' },
            { value: 'api', label: '服务端组', labelEn: 'Backend' },
            { value: 'qa', label: '测试组', labelEn: 'QA', disabled: true },
        ],
    },
];

export const regions = [
    { value: 'east', label: '华东区', labelEn: 'East China' },
    { value: 'south', label: '华南区', labelEn: 'South China' },
];

/** 按毫秒延迟模拟响应；取消时清除定时器并以取消原因拒绝。 */
export function mockDelay(ms: number, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
        signal.throwIfAborted();
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', cancel);
            resolve();
        }, ms);
        /** 收到取消信号时中止等待，避免定时器在页面销毁后继续运行。 */
        function cancel() {
            clearTimeout(timer);
            reject(signal.reason);
        }
        signal.addEventListener('abort', cancel, { once: true });
    });
}

/** 返回地区对应的叶子选项，支持取消或显式触发示例失败以验证重试。 */
export async function loadCities(region: string | number, signal: AbortSignal, fail: boolean) {
    await mockDelay(450, signal);
    if (fail) {
        throw new Error('城市加载失败，请重试');
    }
    const cities =
        region === 'east'
            ? [
                  ['上海', 'Shanghai'],
                  ['杭州', 'Hangzhou'],
                  ['苏州', 'Suzhou'],
              ]
            : [
                  ['广州', 'Guangzhou'],
                  ['深圳', 'Shenzhen'],
                  ['珠海', 'Zhuhai'],
              ];
    return cities.map(([label, labelEn]) => ({ value: label, label, labelEn, leaf: true }));
}
