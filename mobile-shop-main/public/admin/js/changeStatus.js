// changeStatus
const buttonChangeStatus = document.querySelectorAll("[button-change-status");
if (buttonChangeStatus) {
    const formChangeStatus = document.querySelector("#form-change-status");
    const path = formChangeStatus.getAttribute("data-path");

    buttonChangeStatus.forEach(button => {
        button.addEventListener("click", () => {
            const statusCurrent = button.getAttribute("data-status");
            const id = button.getAttribute("data-id");

            const statusChange = statusCurrent;

            const action = path + `/${statusChange}/${id}?_method=PATCH`;
            formChangeStatus.action = action;
            formChangeStatus.submit();
        });
    });
}
// End changeStatus


// Revenue
let eleRevenue = document.querySelector(".revenue");
if (eleRevenue) {
    const eleTotalPrice = document.querySelectorAll("[total-price]");
    let totalRevenue = 0;

    eleTotalPrice.forEach(total => {
        const totalPrice = parseInt(total.getAttribute("total-price"));
        const statusEnd = total.getAttribute("status-end");

        if (statusEnd === "finish") {
            totalRevenue += totalPrice;
        };
    });

    eleRevenue.innerHTML = totalRevenue.toLocaleString('vi-VN') + " đ";
}
// End revenue