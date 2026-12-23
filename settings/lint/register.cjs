const path = require('node:path');

require('tsx/cjs');

/** 供根目录的兼容入口加载同目录下的类型化配置，缺少默认导出时中止检查。 */
module.exports = (configFile) => {
    const configModule = require(path.join(__dirname, configFile));

    if (!Object.prototype.hasOwnProperty.call(configModule, 'default')) {
        throw new TypeError(`Expected ${configFile} to export a default configuration`);
    }

    return configModule.default;
};
