"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../src/config/database");
const config_1 = require("../src/config");
const models_1 = require("../src/models");
const password_1 = require("../src/utils/password");
async function initAdmin() {
    await (0, database_1.connectDatabase)();
    const username = config_1.config.admin.username;
    const existing = await models_1.User.findOne({ username }).exec();
    if (existing) {
        // eslint-disable-next-line no-console
        console.log(`Admin user "${username}" already exists.`);
        return;
    }
    const passwordHash = await (0, password_1.hashPassword)(config_1.config.admin.password);
    await models_1.User.create({
        username,
        passwordHash,
        nickname: username,
        avatar: '',
        points: 0,
        totalPoints: 0,
        level: 1,
        settings: {
            theme: 'auto',
            notifications: true,
            language: 'zh-CN',
            autoLogin: true
        }
    });
    // eslint-disable-next-line no-console
    console.log(`Admin user "${username}" has been created.`);
}
void initAdmin()
    .then(() => {
    process.exit(0);
})
    .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to initialize admin user', err);
    process.exit(1);
});
//# sourceMappingURL=init-admin.js.map