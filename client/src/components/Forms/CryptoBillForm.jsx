import { Row, Col, Label, Input, InputGroup, FormText } from "reactstrap";
import Select from "react-select";
import cx from "classnames";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { IoIosRefresh } from "react-icons/io";
import AvatarImage from "../Image";
import jsQR from "jsqr";
import { useRef } from "react";

const FormattedNumericInput = ({ name, value, onChange, onPaste }) => {
    return <input type="text" className="form-control" name={name} value={value} onChange={onChange} onPaste={onPaste} />;
};

// Component chính của form
const CryptoBillForm = ({
    partyType, // 'buyer' hoặc 'seller'
    partyData, // Dữ liệu của bên đó (this.state.buyer hoặc this.state.seller)
    partySender, // Dữ liệu FB (this.state.buyerSender hoặc this.state.sellerSender)
    isToggleOn,
    onToggleClick,
    onDataChange,
    onRefreshFb,
    getLoading,
    isScam,
    tags, // danh sách tags
    customStyles,
    tagData, // tags đã chọn
    onTagChange,
    currencies = [],
    // ... các props cho select ngân hàng (nếu bạn mở lại)
}) => {
    const partyName = partyType === "buyer" ? "BÊN MUA" : "BÊN BÁN";
    const partyLabel = partyType === "buyer" ? "Khách mua" : "Khách bán";

    const handleNumericChange = e => {
        const { name } = e.target;
        let rawValue = e.target.value.replace(/,/g, "");
        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
            const numericValue = parseFloat(rawValue) || 0;
            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
            onDataChange(partyType, { [name]: newValue });
        }
    };

    const handlePaste = (e, fieldName) => {
        e.preventDefault();
        let pastedText = e.clipboardData.getData("text");
        let rawValue = pastedText.replace(/,/g, "");
        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
            const numericValue = parseFloat(rawValue) || 0;
            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
            onDataChange(partyType, { [fieldName]: newValue });
        }
    };

    const decodeQR = async src => {
        try {
            console.log(src);
            const img = new Image();
            img.src = src;

            await new Promise((res, rej) => {
                img.onload = res;
                img.onerror = rej;
            });

            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");

            canvas.width = img.width;
            canvas.height = img.height;

            ctx.drawImage(img, 0, 0);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

            const result = jsQR(imageData.data, canvas.width, canvas.height, {
                inversionAttempts: "attemptBoth",
            });

            return result?.data || "";
        } catch (error) {
            console.error("Error decoding QR code:", error);
            return "";
        }
    };

    const handlePasteQr = async e => {
        const clipboardData = e.clipboardData;
        if (!clipboardData) {
            console.error("Clipboard data is not available.");
            return;
        }

        const items = clipboardData.items;

        // 1️⃣ Nếu paste ảnh từ clipboard
        for (const item of items) {
            if (item.type.indexOf("image") !== -1) {
                e.preventDefault();

                const blob = item.getAsFile();
                if (!blob) return;

                const url = URL.createObjectURL(blob);

                const text = await decodeQR(url);
                URL.revokeObjectURL(url);

                if (!text) {
                    // nếu muốn báo lỗi:
                    // onDataChange(partyType, { wallet: "Không decode được" });
                    console.log("Không decode được");
                    return;
                }
                console.log(text);
                const cleaned = text.replace(/\s/g, ""); // remove all spaces nếu cần
                onDataChange(partyType, { wallet: cleaned });
                return;
            }
        }

        // 2️⃣ Nếu paste link hình hoặc data:image
        const text = clipboardData.getData("text/plain") || "";
        if (text.startsWith("data:image") || text.startsWith("http")) {
            e.preventDefault();

            const qrText = await decodeQR(text);
            if (!qrText) {
                // onDataChange(partyType, { wallet: "Không decode được" });
                console.log("Không decode được");
                return;
            }
            console.log(qrText);
            const cleaned = qrText.replace(/\s/g, "");
            onDataChange(partyType, { wallet: cleaned });
            return;
        }
    };

    const handleDropQr = async e => {
        e.preventDefault();
        e.stopPropagation();

        const dt = e.dataTransfer;
        if (!dt) return;

        // 1. Nếu có file kéo vào
        if (dt.files && dt.files.length > 0) {
            const file = dt.files[0];

            // chỉ xử lý file image
            if (!file.type.startsWith("image/")) return;

            const url = URL.createObjectURL(file);
            try {
                const text = await decodeQR(url);
                if (!text) return;

                const cleaned = text.replace(/\s/g, "");
                onDataChange(partyType, { wallet: cleaned });
            } finally {
                URL.revokeObjectURL(url);
            }
            return;
        }

        // 2. Một số trình duyệt gửi link ảnh qua items
        if (dt.items && dt.items.length > 0) {
            for (const item of dt.items) {
                if (item.kind === "string") {
                    item.getAsString(async str => {
                        // có thể là URL ảnh
                        if (str.startsWith("http") || str.startsWith("data:image")) {
                            const qrText = await decodeQR(str);
                            if (!qrText) return;
                            const cleaned = qrText.replace(/\s/g, "");
                            onDataChange(partyType, { wallet: cleaned });
                        }
                    });
                    return;
                }
            }
        }
    };

    return (
        <Col lg={6} xs={12} sm={12} className={partyType === "buyer" ? "pe-2" : "ps-2"}>
            {/* Toggle ON/OFF */}
            <Row className="mb-3">
                <Col md={4}>
                    <Label>
                        Tạo cho <span className="fw-bold text-danger">{partyName}</span>?
                    </Label>
                </Col>
                <Col md={8}>
                    <div className="switch has-switch me-2" onClick={onToggleClick}>
                        <div className={cx("switch-animate", { "switch-on": isToggleOn, "switch-off": !isToggleOn })}>
                            <input type="checkbox" checked={isToggleOn} readOnly />
                            <span className="switch-left bg-info">ON</span>
                            <label>&nbsp;</label>
                            <span className="switch-right bg-info">OFF</span>
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Thông tin khách hàng */}
            <Row className="mb-2">
                <Col md={4}>
                    <Label>{partyLabel}</Label>
                </Col>
                <Col md={4} xs={6} className="pe-1">
                    <InputGroup>
                        <Input value={partySender?.facebookId} disabled />
                        <div
                            className="input-group-text"
                            role="button"
                            onClick={() => partySender && !getLoading && onRefreshFb(partySender.facebookId)}>
                            {getLoading ? <FontAwesomeIcon icon={faSpinner} pulse /> : <IoIosRefresh fontSize="18.7px" />}
                        </div>
                    </InputGroup>
                </Col>
                <Col md={4} xs={6} className="ps-1">
                    <InputGroup>
                        <Input value={partySender?.nameCustomer} disabled />
                        <div className="input-group-text" style={{ padding: "0.1rem 0.44rem" }}>
                            <a href={`https://www.facebook.com/${partySender?.facebookId}`} rel="noreferrer" target="_blank">
                                <AvatarImage
                                    src={partySender?.avatar || "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"}
                                    name={partySender?.nameCustomer}
                                    facebookId={partySender?.facebookId}
                                    size={29}
                                />
                            </a>
                        </div>
                    </InputGroup>
                </Col>
            </Row>

            {/* Tags của khách hàng */}
            {tagData && (
                <Row className="mb-3">
                    <Col md={4}></Col>
                    <Col md={8}>
                        <Select isMulti options={tags} styles={customStyles} value={tagData} onChange={onTagChange} placeholder="Tags ..." />
                    </Col>
                </Row>
            )}

            {/* Ngân hàng */}
            <Row className="mb-3">
                <Col md={4}>
                    <Label>Loại tiền {partyLabel}</Label>
                </Col>
                <Col md={8}>
                    <Select
                        value={currencies.map(c => ({ value: c.name, label: c.name })).find(option => option.value === partyData.currency) || null}
                        onChange={e => onDataChange(partyType, { currency: e.value })}
                        options={currencies.map(c => ({
                            value: c.name,
                            label: c.name,
                        }))}
                        placeholder="Chọn loại tiền"
                    />
                </Col>
            </Row>

            {/* Ví */}
            <Row className="mb-3">
                <Col md={4}>
                    <Label>Ví {partyLabel}</Label>
                </Col>
                <Col md={8}>
                    <Input
                        type="text"
                        value={partyData.wallet}
                        onPaste={handlePasteQr}
                        onDrop={handleDropQr}
                        onDragOver={e => e.preventDefault()}
                        onChange={e => onDataChange(partyType, { wallet: e.target.value.replace(/\s/g, "") })}
                        invalid={isScam}
                    />
                    <FormText color="success">*Dán text hoặc ảnh vào đây</FormText>
                    {isScam && <FormText color="danger">Số tài khoản ngân hàng scam</FormText>}
                </Col>
            </Row>

            {/* Số tiền giao dịch */}
            <Row className="mb-3">
                <Col md={4}>
                    <Label>Số tiền giao dịch</Label>
                </Col>
                <Col md={8}>
                    <FormattedNumericInput
                        name="amount"
                        value={partyData.amount}
                        onChange={handleNumericChange}
                        onPaste={e => handlePaste(e, "amount")}
                    />
                </Col>
            </Row>

            {/* Tiền tip */}
            <Row className="mb-3">
                <Col md={4}>
                    <Label>Tiền tip</Label>
                </Col>
                <Col md={8}>
                    <FormattedNumericInput
                        name="bonus"
                        value={partyData.bonus}
                        onChange={handleNumericChange}
                        onPaste={e => handlePaste(e, "bonus")}
                    />
                </Col>
            </Row>
        </Col>
    );
};

export default CryptoBillForm;
