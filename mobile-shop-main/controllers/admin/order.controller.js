const Order = require("../../models/order.model");
const Product = require("../../models/product.model");

const productHelper = require("../../helpers/client/product");

// [GET] /admin/orders
module.exports.index = async (req, res) => {
    let find = {
        deleted: false
    };

    const orders = await Order.find(find);

    if (orders.length > 0) {
        for (const order of orders) {
            for (const item of order.products) {
                const productId = item.product_id;
                const productInfo = await Product.findOne({
                    _id: productId
                }).select("title thumbnail price discountPercentage slug");

                productInfo.priceNew = productHelper.priceNewProduct(productInfo);

                item.productInfo = productInfo;
                item.totalPrice = productInfo.priceNew * item.quantity;
            };

            order.totalPrice = order.products.reduce((sum, item) => sum + item.totalPrice, 0);
        };
    };

    res.render("admin/pages/orders/index.pug", {
        pageTitle: "Quản lý đơn hàng",
        currentPage: "order",
        orderDetail: orders
    });
}

// [GET] /admin/orders/detail/:id
module.exports.detail = async (req, res) => {
    let find = {
        deleted: false,
        _id: req.params.id
    };

    const orders = await Order.findOne(find);

    for (const item of orders.products) {
        const productId = item.product_id;
        const productInfo = await Product.findOne({
            _id: productId
        }).select("title thumbnail price discountPercentage");

        productInfo.priceNew = productHelper.priceNewProduct(productInfo);
        item.totalPrice = productInfo.priceNew * item.quantity;
        item.productInfo = productInfo;    
    };

    orders.totalPrice = orders.products.reduce((sum, item) => sum + item.totalPrice, 0);
   
    res.render("admin/pages/orders/detail.pug", {
        pageTitle: "Chi tiết đơn hàng",
        currentPage: "order",
        orderDetail: orders
    });
}

// [PATCH] /admin/orders/change-status/:status/:id
module.exports.changeStatus = async (req, res) => {
    const status = req.params.status;
    const id = req.params.id;
    
    await Order.updateOne({_id: id}, {
        status: status
    });

    res.redirect("back");
}