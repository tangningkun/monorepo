const path = require('node:path');

require('tsx/cjs');

module.exports = (configFile) => {
    const configModule = require(path.join(__dirname, configFile));

    if (!Object.prototype.hasOwnProperty.call(configModule, 'default')) {
        throw new TypeError(`Expected ${configFile} to export a default configuration`);
    }

    return configModule.default;
};
