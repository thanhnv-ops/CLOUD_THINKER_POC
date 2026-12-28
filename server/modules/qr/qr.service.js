const {
    QRCodeStyling,
} = require("qr-code-styling-node/lib/qr-code-styling.common.js");
const nodeCanvas = require("canvas");
const { createCanvas, loadImage } = require("canvas");

// Hàm tính CRC16-CCITT cho chuỗi đầu vào
function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
            if (crc & 0x8000) {
                crc = (crc << 1) ^ 0x1021;
            } else {
                crc = crc << 1;
            }
            crc &= 0xffff;
        }
    }
    return crc.toString(16).padStart(4, "0").toUpperCase();
}

// Hàm hỗ trợ: thêm số 0 để đảm bảo chuỗi có độ dài 2 ký tự
function pad2zero(num) {
    return num.toString().padStart(2, "0");
}

/**
 * Tạo nội dung mã VietQR dựa trên đầu vào
 * @param {Object} input - Đối tượng đầu vào với các thuộc tính:
 *    bankId: string - Mã ngân hàng
 *    accountId: string - Số tài khoản hoặc mã định danh người thụ hưởng
 *    amount: number (optional) - Số tiền giao dịch
 *    description: string (optional) - Nội dung giao dịch
 * @returns {string} Chuỗi mã VietQR hoàn chỉnh
 */
const makeVietQRContent = (input) => {
    let v = "000201010211";
    const bankId = input.bankId;
    const accountId = input.accountId;
    const bankIdLen = bankId.length;
    const accountIdLen = accountId.length;

    // Field 38: Merchant Account Information
    // Tổng độ dài = độ dài bankId + độ dài accountId + 38 (theo quy định)
    const total_len = bankIdLen + accountIdLen + 38;
    v += "38" + pad2zero(total_len);
    v += "0010A000000727"; // GUID cố định của NAPAS
    // Subfield trong Merchant Account Information:
    // Tổng độ dài subfield = độ dài bankId + độ dài accountId + 8
    const sub_len = bankIdLen + accountIdLen + 8;
    v += "01" + pad2zero(sub_len);
    // Subfield "00": chứa bankId
    v += "00" + pad2zero(bankIdLen) + bankId;
    // Subfield "01": chứa accountId
    v += "01" + pad2zero(accountIdLen) + accountId;

    // Mã dịch vụ chuyển tiền nhanh (đến tài khoản)
    v += "0208QRIBFTTA";
    // Mã tiền tệ (ID "53"): 704 cho VND, được mã hoá với độ dài "03"
    v += "5303704";

    // Số tiền giao dịch (ID "54"), nếu có
    if (input.amount) {
        const amountStr = input.amount.toString();
        v += "54" + pad2zero(amountStr.length) + amountStr;
    }

    // Mã quốc gia (ID "58"): VN
    v += "5802VN";

    // Thông tin bổ sung (ID "62"), nếu có: ví dụ là nội dung giao dịch
    if (input.description) {
        const desc = input.description;
        // Lưu ý: độ dài của phần giá trị được tính là độ dài của chuỗi desc cộng 4 (theo định dạng)
        v +=
            "62" +
            pad2zero(desc.length + 4) +
            "08" +
            pad2zero(desc.length) +
            desc;
    }

    // Thêm ID của CRC (ID "63") với độ dài cố định là "04"
    v += "6304";
    // Tính checksum CRC16-CCITT cho toàn bộ chuỗi vừa tạo (bao gồm "6304")
    v += crc16(v);
    return v;
};

// Ví dụ sử dụng: Tạo mã VietQR cho VPBank
const inputVPBank = {
    bankId: "970432", // Mã ngân hàng VPBank
    accountId: "0586593333", // Số tài khoản
    amount: 200000, // Số tiền 200,000 VNĐ
    description: "test qrcode vpbank", // Nội dung giao dịch
};

const generateQr = async (data) => {
    let input = {};
    if (data.binBank) input.bankId = data.binBank;
    if (data.bankAccount) input.accountId = data.bankAccount;
    if (data.amount) input.amount = data.amount;
    if (data.content) input.description = data.content;
    const text = makeVietQRContent(input);
    const options = {
        type: "canvas",
        shape: "square",
        width: 518,
        height: 518,
        data: text,
        margin: 0,
        qrOptions: {
            typeNumber: "0",
            mode: "Byte",
            errorCorrectionLevel: "Q",
        },
        imageOptions: {
            saveAsBlob: true,
            hideBackgroundDots: true,
            imageSize: 0.4,
            margin: 0,
        },
        dotsOptions: {
            type: "classy-rounded",
            color: "#e65151",
            roundSize: true,
            gradient: {
                type: "linear",
                rotation: 0,
                colorStops: [
                    { offset: 0, color: "#1C892E" },
                    { offset: 1, color: "#104E1A" },
                ],
            },
        },
        backgroundOptions: {
            round: 0,
            color: "#ffffff",
            gradient: null,
        },
        image: "https://mayman.tathanhan.vn/images/logo/qr-img.png",
        cornersSquareOptions: {
            type: "dot",
            color: "#ECAC16",
            gradient: {
                type: "linear",
                rotation: 0,
                colorStops: [
                    { offset: 0, color: "#FCB206" },
                    { offset: 1, color: "#CC961A" },
                ],
            },
        },
        cornersDotOptions: {
            type: "",
            color: "#ECAC16",
            gradient: {
                type: "linear",
                rotation: 0,
                colorStops: [
                    { offset: 0, color: "#FCB206" },
                    { offset: 1, color: "#CC961A" },
                ],
            },
        },
    };

    const qrCodeImage = new QRCodeStyling({
        nodeCanvas,
        ...options,
    });

    try {
        const buffer = await qrCodeImage.getRawData("png");
        const qrImage = await loadImage(buffer);

        const height = data.mode === "full" ? 776 : 600;
        const canvas = createCanvas(600, height);
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (data.mode === "full") {
            ctx.drawImage(qrImage, 41, 75, 518, 518);

            ctx.strokeStyle = "#F0C55E";
            ctx.lineWidth = 2;
            ctx.strokeRect(37, 71, 526, 526);
        } else {
            ctx.drawImage(qrImage, 41, 41, 518, 518);

            ctx.strokeStyle = "#F0C55E";
            ctx.lineWidth = 2;
            ctx.strokeRect(37, 37, 526, 526);
        }

        if (data.mode === "full") {
            const logoImage = await loadImage(data.logo);

            const logoWidth = 268;
            const logoHeight = 100;
            const logoX = (canvas.width - logoWidth) / 2;
            const logoY = 670;

            ctx.drawImage(logoImage, 0, -15, logoWidth, logoHeight);

            ctx.strokeStyle = "#F0C55E";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(253, 25);
            ctx.lineTo(253, 65);
            ctx.stroke();

            ctx.fillStyle = "#153070";
            ctx.font = "bold 30px Arial";
            ctx.textAlign = "center";
            ctx.fillText("GDTG - Tạ Thanh An", 430, 55);
        }

        if (data.amount && data.mode === "full") {
            ctx.fillStyle = "#204CB4";
            ctx.font = "bold 24px Arial";
            ctx.textAlign = "center";
            ctx.fillText(
                `Số tiền: ${new Intl.NumberFormat("en-US").format(
                    data.amount
                )} VND`,
                310,
                625
            );
        }
        if (data.content && data.mode === "full") {
            ctx.fillStyle = "#204CB4";
            ctx.font = "24px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`Nội dung: ${data.content}`, 310, 654);
        }
        if (data.bankAccount && data.mode === "full") {
            ctx.fillStyle = "#204CB4";
            ctx.font = "bold 24px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`Số TK: ${data.bankAccount}`, 310, 683);
        }
        if (data.bankAccountName && data.mode === "full") {
            ctx.fillStyle = "#204CB4";
            ctx.font = "24px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`Chủ TK: ${data.bankAccountName}`, 310, 712);
        }
        if (data.checkCode && data.mode === "full") {
            ctx.fillStyle = "#204CB4";
            ctx.font = "bold 24px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`Mã check: ${data.checkCode}`, 310, 741);
            ctx.fillStyle = "#204CB4";
            ctx.font = "24px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`Check tại https://check.tathanhan.com`, 310, 770);
        }
        const base64Image = canvas.toDataURL("image/png");
        return base64Image;
    } catch (error) {
        console.error(error);
        return "";
    }
};

module.exports = {
    makeVietQRContent,
    generateQr,
};
