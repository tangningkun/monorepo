<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from '@prism/ui';

const props = defineProps<{
    isCurious: boolean;
    usernameLength: number;
    isPrivate: boolean;
    hasError: boolean;
    isHappy: boolean;
    isBusy: boolean;
}>();
const { t } = useI18n();
const artworkRef = ref<InstanceType<typeof AButton>>();
const isGreeting = ref(false);
const readingProgress = computed(() => Math.min(props.usernameLength / 12, 1));
const expression = computed(() => {
    if (props.isBusy) {
        return 'thinking';
    }
    if (props.hasError) {
        return 'oops';
    }
    if (props.isPrivate) {
        return 'quiet';
    }
    return props.isHappy || isGreeting.value ? 'love' : 'hello';
});

let greetingTimer: number;
/** 短暂显示问候表情，连续点击时从最后一次重新计时。 */
function greet() {
    window.clearTimeout(greetingTimer);
    isGreeting.value = true;
    greetingTimer = window.setTimeout(() => {
        isGreeting.value = false;
    }, 1300);
}

// 只把归一化的视线方向交给 CSS，不让指针移动触发整个表单重绘。
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let frame = 0;
/** 每帧最多更新一次视线；触屏、输入隐私信息或偏好减少动画时不跟随指针。 */
function handlePointerMove(event: PointerEvent) {
    if (frame || reducedMotion.matches || event.pointerType === 'touch' || props.isPrivate || props.isBusy) {
        return;
    }
    frame = requestAnimationFrame(() => {
        frame = 0;
        const artwork: HTMLButtonElement | undefined = artworkRef.value?.$el;
        if (!artwork) {
            return;
        }
        const { left, top, width, height } = artwork.getBoundingClientRect();
        const x = event.clientX - left - width / 2;
        const y = event.clientY - top - height / 2;
        const distance = Math.max(width / 3, Math.hypot(x, y), 1);
        artwork.style.setProperty('--look-x', String(x / distance));
        artwork.style.setProperty('--look-y', String(y / distance));
    });
}

onMounted(() => window.addEventListener('pointermove', handlePointerMove, { passive: true }));
onBeforeUnmount(() => {
    window.removeEventListener('pointermove', handlePointerMove);
    cancelAnimationFrame(frame);
    window.clearTimeout(greetingTimer);
});
</script>

<template>
    <a-button
        ref="artworkRef"
        class="login-art"
        type="text"
        :aria-label="t('login.greet')"
        :style="{ '--progress': readingProgress }"
        :class="{ curious: isCurious, private: isPrivate || isBusy, greeting: isGreeting, oops: hasError }"
        @click="greet"
    >
        <svg class="block w-full overflow-visible" viewBox="0 0 640 456" fill="none" aria-hidden="true">
            <defs>
                <radialGradient id="p-blue" cx=".25" cy=".1" r=".95">
                    <stop stop-color="#979aff" />
                    <stop offset=".38" stop-color="#6864ff" />
                    <stop offset=".76" stop-color="#5046ef" />
                    <stop offset="1" stop-color="#3529bf" />
                </radialGradient>
                <radialGradient id="p-mint" cx=".25" cy=".08" r="1">
                    <stop stop-color="#a0f7dc" />
                    <stop offset=".48" stop-color="#58e0bd" />
                    <stop offset=".82" stop-color="#2ec9ad" />
                    <stop offset="1" stop-color="#15a79c" />
                </radialGradient>
                <radialGradient id="p-mango" cx=".34" cy=".1" r=".96">
                    <stop stop-color="#ffe88d" />
                    <stop offset=".46" stop-color="#ffcc48" />
                    <stop offset=".83" stop-color="#ffac25" />
                    <stop offset="1" stop-color="#f18a21" />
                </radialGradient>
                <radialGradient id="p-rose" cx=".24" cy=".09" r=".96">
                    <stop stop-color="#ffd1e2" />
                    <stop offset=".57" stop-color="#ff93b5" />
                    <stop offset="1" stop-color="#f1699a" />
                </radialGradient>
                <radialGradient id="p-shadow">
                    <stop stop-color="#281577" stop-opacity=".38" />
                    <stop offset="1" stop-color="#3522ae" stop-opacity="0" />
                </radialGradient>
                <radialGradient id="p-shine" cx=".5" cy=".55" r=".56">
                    <stop offset=".74" stop-color="#fff" stop-opacity="0" />
                    <stop offset="1" stop-color="#fff" stop-opacity=".4" />
                </radialGradient>
                <filter id="p-noise">
                    <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch" />
                    <feColorMatrix type="saturate" values="0" />
                </filter>
                <pattern id="p-grain" width="150" height="150" patternUnits="userSpaceOnUse">
                    <rect width="150" height="150" filter="url(#p-noise)" opacity=".2" />
                </pattern>
                <path id="p-spark" d="M0-27Q4-4 23 0Q4 4 0 27Q-4 4-23 0Q-4-4 0-27" />
                <path id="p-blue-body" d="M0 116C0 42 43 0 110 0s110 42 110 116v141q0 80-80 80H80Q0 337 0 257Z" />
                <rect id="p-mint-body" width="178" height="230" rx="60" />
                <path id="p-mango-body" d="M0 119C0 55 49 0 120 0s120 55 120 119c0 60-30 76-120 76S0 179 0 119Z" />
                <path
                    id="p-star-body"
                    d="M-22-49Q0-90 22-49L32-32 52-29Q97-22 65 10L50 25 53 44Q61 87 21 68L0 58-21 68Q-61 87-53 44L-50 25-65 10Q-97-22-52-29L-32-32Z"
                />
                <g id="p-eye">
                    <ellipse rx="23" ry="28" fill="white" />
                    <g class="pupil">
                        <ellipse rx="12" ry="16" fill="currentColor" />
                        <circle cx="-3" cy="-7" r="3.8" fill="white" />
                    </g>
                </g>
                <g id="p-dot">
                    <ellipse rx="8.5" ry="12" fill="currentColor" />
                    <circle cx="-2" cy="-5" r="2.7" fill="white" />
                </g>
                <linearGradient id="p-glove" x2=".3" y2="1">
                    <stop stop-color="#e9eaff" />
                    <stop offset=".5" stop-color="#b4b4ff" />
                    <stop offset="1" stop-color="#8381ff" />
                </linearGradient>
                <g id="p-mitten">
                    <ellipse cy="10" rx="51" ry="52" fill="url(#p-shadow)" />
                    <path
                        d="M-31-6q0-32 18-21 9-23 24-7 18-7 16 21l-1 10q17-8 10 11c-8 21-19 32-37 32q-30 0-30-46Z"
                        fill="url(#p-glove)"
                    />
                    <path
                        d="m-13-27-1 11m25-18-1 15M26-3l-6 8"
                        stroke="#908cf6"
                        stroke-linecap="round"
                        stroke-width="3.5"
                    />
                </g>
            </defs>

            <g class="sparkles">
                <use href="#p-spark" transform="translate(494 88) rotate(10) scale(1.05)" fill="#ffbd27" />
                <use href="#p-spark" transform="translate(531 65) scale(.48)" fill="#ffbd27" />
                <use href="#p-spark" transform="translate(54 240) rotate(-10) scale(.85)" fill="#8672ff" />
                <use href="#p-spark" transform="translate(599 288) rotate(9) scale(.65)" fill="#fff" />
                <circle cx="557" cy="154" r="7" fill="#ff91b4" />
                <circle cx="72" cy="177" r="5" fill="#fff" />
                <path
                    d="m590 226 13-8m-9 23 17-1M60 316l-19-8m22 23-13 2"
                    stroke="#7661ea"
                    stroke-width="6"
                    stroke-linecap="round"
                />
            </g>
            <ellipse cx="319" cy="403" rx="311" ry="39" fill="url(#p-shadow)" />
            <ellipse cx="480" cy="405" rx="125" ry="23" fill="url(#p-shadow)" />
            <ellipse cx="196" cy="412" rx="146" ry="21" fill="url(#p-shadow)" />
            <ellipse cx="361" cy="431" rx="97" ry="16" fill="url(#p-shadow)" />

            <!-- 气泡与表单状态同步，插画不读取账号和密码文本。 -->
            <g transform="translate(136 99) rotate(-12)">
                <g class="bubble">
                    <path
                        d="M0 53c-42 0-74-22-74-54s32-54 74-54S74-33 74-1q0 27-31 43l6 19q1 6-5 4L20 51Z"
                        fill="white"
                    />
                    <g :key="expression" class="bubble-mark">
                        <path
                            v-if="expression === 'hello'"
                            d="m-35-20-6 36m31-36-6 36m-23-16 29-3M6-3 3 16m6-36-1 1m27-2-5 22m-3 14v1"
                            stroke="currentColor"
                            stroke-width="9"
                            stroke-linecap="round"
                        />
                        <path
                            v-else-if="expression === 'love'"
                            d="M0 26C-55-8-23-39 0-16 23-39 55-8 0 26"
                            fill="#ff6e97"
                        />
                        <path
                            v-else-if="expression === 'oops'"
                            d="M-13-13C-10-32 21-22 11-7Q9-4 1 2V6M1 20v1"
                            stroke="currentColor"
                            stroke-width="9"
                            stroke-linecap="round"
                        />
                        <g v-else fill="currentColor">
                            <circle v-for="i in 3" :key="i" :cx="(i - 2) * 23" r="6" />
                        </g>
                    </g>
                </g>
            </g>

            <g transform="translate(186 52) rotate(5 110 330)">
                <g class="friend blue">
                    <path
                        d="M94 6q-3-15-18-21m30 17q-1-21 11-31m0 32q6-12 20-14"
                        stroke="var(--m-text)"
                        stroke-width="8"
                        stroke-linecap="round"
                    />
                    <use href="#p-blue-body" fill="url(#p-blue)" />
                    <use href="#p-blue-body" fill="url(#p-shine)" />
                    <use href="#p-blue-body" fill="url(#p-grain)" />
                    <g transform="translate(106 97)">
                        <g class="face">
                            <g class="eyes">
                                <use href="#p-eye" x="-32" />
                                <use href="#p-eye" x="32" />
                            </g>
                            <g fill="#ff9abd">
                                <ellipse cx="-62" cy="30" rx="14" ry="8" />
                                <ellipse cx="62" cy="30" rx="14" ry="8" />
                            </g>
                            <path v-if="hasError" d="M-14 50q14-17 28 0" class="smile" />
                            <g v-else>
                                <path d="M-22 36q0-4 5-4h34q5 0 5 4c-2 29-42 29-44 0" fill="currentColor" />
                                <path d="M-14 51q10-12 26 1-13 11-26-1" fill="#ff86a4" />
                            </g>
                        </g>
                        <g class="hand left-hand"><use href="#p-mitten" /></g>
                        <g class="hand right-hand"><use href="#p-mitten" transform="scale(-1 1)" /></g>
                    </g>
                </g>
            </g>

            <g transform="translate(401 184) rotate(-8 89 219) scale(1 .96)">
                <g class="friend mint">
                    <use href="#p-mint-body" fill="url(#p-mint)" />
                    <use href="#p-mint-body" fill="url(#p-shine)" />
                    <use href="#p-mint-body" fill="url(#p-grain)" />
                    <g transform="translate(86 89)">
                        <g class="face">
                            <g class="eyes">
                                <use href="#p-dot" x="-35" />
                                <use href="#p-dot" x="35" />
                            </g>
                            <path d="M-45 3q10 9 20 0m50 0q10 9 20 0" class="smile closed" />
                            <g stroke="currentColor" stroke-width="6">
                                <circle cx="-37" r="31" />
                                <circle cx="37" r="31" />
                                <path d="M-7-1q7-6 14 0" />
                            </g>
                            <path
                                d="M-59-6q2-9 11-13m62 13q2-9 11-13"
                                stroke="white"
                                stroke-width="5"
                                stroke-linecap="round"
                                opacity=".72"
                            />
                            <path d="M-10 36q10 12 20 0" class="smile" />
                        </g>
                    </g>
                </g>
            </g>

            <g transform="translate(79 216) rotate(-4 120 188)">
                <g class="friend mango">
                    <path d="M116 14Q105-12 68-19q-3 38 48 33" fill="#0cb38e" />
                    <path d="M110 12q-5-49 51-54 5 45-51 54" fill="#26ca94" />
                    <use href="#p-mango-body" fill="url(#p-mango)" />
                    <use href="#p-mango-body" fill="url(#p-shine)" />
                    <use href="#p-mango-body" fill="url(#p-grain)" />
                    <g transform="translate(117 93)">
                        <g class="face">
                            <g fill="#ff8461">
                                <ellipse cx="-57" cy="23" rx="15" ry="9" />
                                <ellipse cx="57" cy="23" rx="15" ry="9" />
                            </g>
                            <g class="eyes">
                                <use href="#p-eye" transform="translate(-32) scale(.82)" />
                                <use href="#p-eye" transform="translate(32) scale(.82)" />
                            </g>
                            <path d="M-45 0q13 14 26 0m38 0q13 14 26 0" class="smile closed" />
                            <path d="M-16 30q16 19 32 0" class="smile" />
                        </g>
                    </g>
                </g>
            </g>

            <g transform="translate(362 361) rotate(9)">
                <g class="friend rose">
                    <use href="#p-star-body" fill="url(#p-rose)" />
                    <use href="#p-star-body" fill="url(#p-grain)" />
                    <g transform="translate(0 9) scale(.78)">
                        <g class="face">
                            <g class="eyes">
                                <use href="#p-dot" x="-28" />
                                <use href="#p-dot" x="28" />
                            </g>
                            <path d="M-38 2q10 10 20 0m36 0q10 10 20 0" class="smile closed" />
                            <path d="M-8 11q8 10 16 0" class="smile" />
                        </g>
                    </g>
                </g>
            </g>
        </svg>
    </a-button>
</template>

<style scoped lang="scss">
.login-art {
    --look-x: 0.62;
    --look-y: 0.08;

    display: block;
    height: auto;
    padding: 0;
    border: 0;
    width: min(90%, 650px, 70vh);
    color: #201d45;
    border-radius: 28px;
    -webkit-tap-highlight-color: transparent;

    &:not(:disabled):is(:hover, :active) {
        background: transparent;
        color: #201d45;
    }
}

.smile {
    stroke: currentcolor;
    stroke-width: 6;
    stroke-linecap: round;
}

.friend,
.bubble,
.bubble-mark,
.eyes,
.sparkles {
    transform-box: fill-box;
    transform-origin: center;
}

.friend {
    transform-origin: bottom;
    transition: transform var(--m-motion-slow) var(--m-ease-out);
}

.face {
    transform: translate(calc(var(--look-x) * 10px), calc(var(--look-y) * 9px));
    transition: transform var(--m-motion-normal) var(--m-ease-out);
}

.rose {
    filter: drop-shadow(0 5px 6px rgb(56 19 92 / 18%));
}

.pupil {
    transform: translate(calc(var(--look-x) * 9px), calc(var(--look-y) * 10px));
    transition: transform var(--m-motion-fast) var(--m-ease-out);
}

.curious {
    .blue {
        transform: skewX(calc(-3deg - 3deg * var(--progress))) scaleY(1.04);
    }

    .mint {
        transform: rotate(8deg);
    }

    .mango {
        transform: rotate(4deg) scaleY(1.06);
    }

    .face {
        transform: translate(calc(5px + 9px * var(--progress)), 4px);
    }

    .pupil {
        transform: translate(calc(3px + 7px * var(--progress)), 2px);
    }
}

.hand {
    opacity: 0;
    transition:
        transform var(--m-motion-slow) var(--m-ease-out),
        opacity var(--m-motion-fast);
}

.left-hand {
    transform: translate(-68px, 115px) rotate(-34deg);
}

.right-hand {
    transform: translate(68px, 115px) rotate(34deg);
}

.closed {
    display: none;
}

.private {
    .face {
        transform: translateY(6px);
    }

    .eyes {
        visibility: hidden;
    }

    .closed {
        display: block;
    }

    .hand {
        opacity: 1;
    }

    .left-hand {
        transform: translate(-38px, 0) rotate(-6deg);
    }

    .right-hand {
        transform: translate(38px, 0) rotate(6deg);
    }

    .mint {
        transform: rotate(6deg) scaleY(0.94);
    }

    .mango {
        transform: scaleY(0.94);
    }
}

@media (prefers-reduced-motion: no-preference) {
    .eyes {
        animation: blink 5s infinite;
    }

    .mango .eyes {
        animation-delay: -1.2s;
    }

    .rose .eyes {
        animation-delay: -2.4s;
    }

    .mint .eyes {
        animation-delay: -3.6s;
    }

    .bubble {
        animation: hover-bubble 5s ease-in-out infinite;
    }

    .bubble-mark {
        animation: pop 0.32s var(--m-ease-out);
    }

    .sparkles {
        animation: twinkle 4s ease-in-out alternate infinite;
    }

    .greeting .friend {
        animation: bounce 0.55s var(--m-ease-standard);
    }

    .greeting .mint {
        animation-delay: 0.1s;
    }

    .greeting .rose {
        animation-delay: 0.2s;
    }

    .greeting .mango {
        animation-delay: 0.3s;
    }

    .oops .blue {
        animation: shake 0.4s ease-out;
    }
}

@keyframes blink {
    0%,
    92%,
    96%,
    100% {
        transform: scaleY(1);
    }

    94% {
        transform: scaleY(0.05);
    }
}

@keyframes hover-bubble {
    50% {
        transform: translateY(-8px) rotate(3deg);
    }
}

@keyframes pop {
    from {
        transform: scale(0.4) rotate(-10deg);
    }
}

@keyframes twinkle {
    to {
        transform: scale(0.96);
        opacity: 0.74;
    }
}

@keyframes bounce {
    24%,
    85% {
        transform: scale(1.04, 0.92);
    }

    54% {
        transform: translateY(-26px) rotate(-5deg);
    }
}

@keyframes shake {
    25%,
    75% {
        transform: rotate(-4deg);
    }

    50% {
        transform: rotate(4deg);
    }
}

@media (width <= 820px) {
    .login-art {
        width: clamp(130px, min(28svh, 95svh - 485px), 274px);
    }
}
</style>
