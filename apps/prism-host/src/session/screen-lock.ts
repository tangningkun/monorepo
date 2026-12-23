/** 当前标签页存在此键即恢复隐私遮罩；仅解锁或确认退出时删除，不作为登录凭据。 */
export const screenLockKey = 'prism:screen-lock';

const encoder = new TextEncoder();

/** 将盐或派生结果编码为定长小写十六进制文本，保留前导零。 */
function hex(bytes: Uint8Array) {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** v1 固定使用 PBKDF2-SHA-256，以盐的十六进制文本和原样密码派生 256 位摘要。 */
async function derive(password: string, salt: string) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600_000 },
        key,
        256,
    );
    return hex(new Uint8Array(bits));
}

/** 每次锁屏生成独立的 128 位随机盐，只返回可写入会话的「版本:盐:摘要」。 */
export async function createScreenLock(password: string) {
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    return `v1:${salt}:${await derive(password, salt)}`;
}

/** 用保存的盐重新派生摘要；记录缺失、损坏或版本未知时不允许解锁。 */
export async function matchesScreenLock(password: string, stored: string | null) {
    const match = stored?.match(/^v1:([0-9a-f]{32}):([0-9a-f]{64})$/);
    return !!match && (await derive(password, match[1])) === match[2];
}
