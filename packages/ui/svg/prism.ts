import { defineComponent, h } from 'vue';

export default defineComponent({
    name: 'PrismIcon',
    setup() {
        return () =>
            h(
                'svg',
                {
                    xmlns: 'http://www.w3.org/2000/svg',
                    viewBox: '0 0 24 24',
                    fill: 'none',
                    stroke: 'currentColor',
                    'stroke-linecap': 'round',
                    'stroke-linejoin': 'round',
                },
                [h('path', { d: 'M4 19 12 4l8 15H4Zm8-15v10m-8 5 8-5 8 5' })],
            );
    },
});
