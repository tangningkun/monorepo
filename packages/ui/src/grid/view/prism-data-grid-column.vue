<script setup lang="ts">
import type { ColumnBase, Scalar } from '../core/types';

// 仅提供模板参数提示，由表格读取元数据，不创建独立列实例。
defineProps<
    ColumnBase & {
        field?: string;
        value?: (row: object) => Scalar;
        format?: (value: unknown, row: object) => string;
        validate?: (value: unknown, row: object) => string | undefined;
    }
>();
</script>
