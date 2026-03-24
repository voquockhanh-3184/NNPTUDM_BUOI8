const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    secure: false,
    auth: {
        user: "be4cda7a97301b",
        pass: "449b7619970f79"
    },
});

module.exports = {
    sendMail: async (to, url) => {
        try {
            const info = await transporter.sendMail({
                from: '"Hệ thống Admin" <Admin@hahah.com>',
                to: to,
                subject: "Yêu cầu đặt lại mật khẩu",
                text: "Click vào đây để reset mật khẩu của bạn",
                html: `Click vào <a href="${url}">đây</a> để reset mật khẩu.`,
            });
            console.log("Email Reset gửi thành công ID:", info.messageId);
        } catch (error) {
            console.error("Lỗi gửi email:", error.message);
        }
    },
    sendCredentialsMail: async (to, username, password) => {
        try {
            const info = await transporter.sendMail({
                from: '"Hệ thống Admin" <Admin@hahah.com>',
                to: to,
                subject: "Thông tin tài khoản mới của bạn",
                text: `Chào ${username},\n\nTài khoản của bạn đã được tạo.\nUsername: ${username}\nPassword: ${password}`,
                html: `
                    <h3>Chào ${username},</h3>
                    <p>Tài khoản của bạn đã được khởi tạo thành công.</p>
                    <ul>
                        <li><b>Username:</b> ${username}</li>
                        <li><b>Password:</b> <code style="background: #eee; padding: 2px 5px;">${password}</code></li>
                        <li><b>Role:</b> user</li>
                    </ul>
                    <p>Vui lòng đăng nhập và đổi mật khẩu ngay lập tức.</p>
                `,
            });
            console.log("Email thông tin tài khoản gửi thành công ID:", info.messageId);
        } catch (error) {
            console.error(`Lỗi gửi email cho ${to}:`, error.message);
        }
    }
};