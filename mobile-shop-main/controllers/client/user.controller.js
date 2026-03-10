const md5 = require("md5");
const User = require("../../models/user.model");
const ForgotPassword = require("../../models/forgot-password.model");
const Cart = require("../../models/cart.model");
const Order = require("../../models/order.model");
const Product = require("../../models/product.model");

const generateHelper = require("../../helpers/client/generate");
const sendMailHelper = require("../../helpers/client/sendMail");
const productHelper = require("../../helpers/client/product");

// [GET] /user/register 
module.exports.register = async (req, res) => {
    res.render("client/pages/user/register.pug", {
        pageTitle: "Đăng ký"
    });
}

// [POST] /user/register
module.exports.registerPost = async (req, res) => {
    const existEmail = await User.findOne({
        email: req.body.email
    });

    if (existEmail) {
        req.flash("error", "Email đã tồn tại!");
        res.redirect("back");
        return;
    };

    req.body.password = md5(req.body.password);

    const user = new User(req.body);
    await user.save();

    res.cookie("tokenUser", user.tokenUser);
    req.flash("success", "Đăng ký thành công!");
    res.redirect("/");
}

// [GET] /user/login 
module.exports.login = async (req, res) => {
    res.render("client/pages/user/login.pug", {
        pageTitle: "Đăng nhập"
    });
}

// [POST] /user/login 
module.exports.loginPost = async (req, res) => {
    const email = req.body.email;
    const password = req.body.password;

    const user = await User.findOne({
        email: email,
        deleted: false
    });

    if (!user) {
        req.flash("error", "Email không tồn tại!");
        res.redirect("back");
        return;
    };

    if (md5(password) !== user.password) {
        req.flash("error", "Sai mật khẩu!");
        res.redirect("back");
        return;
    };

    if (user.status === "inactive") {
        req.flash("error", "Tài khoản đang bị khóa!");
        res.redirect("back");
        return;
    };

    const cart = await Cart.findOne({
        user_id: user.id
    });

    if (cart) {
        res.cookie("cardId", cart.id);
    } else {
        await Cart.updateOne({ _id: req.cookies.cartId }, {
            user_id: user.id
        });
    }

    res.cookie("tokenUser", user.tokenUser);
    req.flash("success", "Đăng nhập thành công!");
    res.redirect("/");
}

// [GET] /user/logout 
module.exports.logout = async (req, res) => {
    res.clearCookie("tokenUser");
    res.clearCookie("cardId");
    req.flash("error", "Đã đăng xuất tài khoản!");
    res.redirect("/");
}

// [GET] /user/password/forgot 
module.exports.forgotPassword = async (req, res) => {
    res.render("client/pages/user/forgot-password.pug", {
        pageTitle: "Lấy lại mật khẩu"
    });
}

// [POST] /user/password/forgot 
module.exports.forgotPasswordPost = async (req, res) => {
    const email = req.body.email;

    const user = await User.findOne({
        email: email,
        deleted: false
    });

    if (!user) {
        req.flash("error", "Email không tồn tại!");
        res.redirect("back");
        return;
    }

    // Lưu thông tin vào database
    const otp = generateHelper.generateRandomNumber(8);

    const objectforgotPassword = {
        email: email,
        otp: otp,
        expireAt: Date.now()
    };
    const forgotPassword = new ForgotPassword(objectforgotPassword);
    await forgotPassword.save();

    // Nếu tồn tại email thì gửi mã OTP qua email 
    const subject = "Mã OTP xác minh lấy lại mật khẩu";
    const html = `
        Kính gửi ${user.fullName},
        <br>
        Chúng tôi đã nhận được yêu cầu của bạn về việc xác thực lấy lại mật khẩu. Dưới đây là mã OTP của bạn:
        <br>
        **Mã OTP của bạn: <b style="color: green;"> ${otp} </b>**
        <br>
        Lưu ý: Mã này chỉ có hiệu lực trong vòng 5 phút và sẽ hết hạn sau thời gian này. Vui lòng không chia sẻ mã OTP này với bất kỳ ai để đảm bảo an toàn cho tài khoản của bạn.
        Nếu bạn không yêu cầu mã OTP này, vui lòng bỏ qua email này hoặc liên hệ với chúng tôi ngay lập tức để được hỗ trợ.
        <br>
        Trân trọng, <br>  
        Team Nine Shop  <br>
        Bộ phận Hỗ trợ Khách hàng  <br>
        Email: support@yourcompany.com  <br>
        Số điện thoại: 0968686868 <br>
    `
    sendMailHelper.sendMail(email, subject, html);

    res.redirect(`/user/password/otp?email=${email}`);
}

// [GET] /user/password/otp 
module.exports.otpPassword = async (req, res) => {
    const email = req.query.email;

    res.render("client/pages/user/otp-password.pug", {
        pageTitle: "Nhập mã OTP",
        email: email
    });
}

// [POST] /user/password/otp 
module.exports.otpPasswordPost = async (req, res) => {
    const email = req.body.email;
    const otp = req.body.otp;

    const result = await ForgotPassword.findOne({
        email: email,
        otp: otp
    });

    if (!result) {
        req.flash("error", "OTP không hợp lệ!");
        res.redirect("back");
        return;
    };

    const user = await User.findOne({
        email: email
    });

    res.cookie("tokenUser", user.tokenUser);
    res.redirect("/user/password/reset");
}

// [GET] /user/password/reset 
module.exports.resetPassword = async (req, res) => {
    res.render("client/pages/user/reset-password.pug", {
        pageTitle: "Đổi mật khẩu",
    });
}

// [POST] /user/password/reset 
module.exports.resetPasswordPost = async (req, res) => {
    const password = req.body.password;
    const tokenUser = req.cookies.tokenUser;

    await User.updateOne({ tokenUser: tokenUser }, {
        password: md5(password)
    });

    req.flash("success", "Đổi mật khẩu thành công!");
    res.redirect("/");
}

// [GET] /user/info 
module.exports.info = async (req, res) => {
    // history
    const historyOrders = await Order.find({
        deleted: false,
        user_id: res.locals.user.id
    });

    if (historyOrders.length > 0) {
        for (const order of historyOrders) {
            for (const item of order.products) {
                const productId = item.product_id;
                const productInfo = await Product.findOne({
                    _id: productId
                }).select("title thumbnail price discountPercentage slug");

                productInfo.priceNew = productHelper.priceNewProduct(productInfo);

                item.productInfo = productInfo;
                item.totalPrice = productInfo.priceNew * item.quantity; //tổng tiền từng đơn
            };

            order.totalPrice = order.products.reduce((sum, item) => sum + item.totalPrice, 0); //tổng tiền cả đơn
        };
    };

    res.render("client/pages/user/info.pug", {
        pageTitle: "Thông tin tài khoản",
        historyOrders: historyOrders
    });
}

// [PATCH] /user/info/edit/:id
module.exports.editInfo = async (req, res) => {
    try {
        await User.updateOne({ _id: req.params.id }, {
            ...req.body
        });

        req.flash("success", "Cập nhật thành công!");
    } catch (error) {
        req.flash("error", "Cập nhật thất bại!");
    }

    res.redirect("back");
};