import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Row, Col, Label, Input, InputGroup, FormText } from "reactstrap";
import Select from "react-select";
import { CopyToClipboard } from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { IoIosRefresh } from "react-icons/io";
import cx from "classnames";
import { typeFee } from "../../DemoPages/CreateTransaction";
import { transformTags } from "../../DemoPages/Box";
import StatusBadge from "../../DemoPages/Transactions/Tables/StatusBadge";
import { customStyles } from "../../DemoPages/CryptoTransactions/Tables";
import { useCallback, useEffect, useState } from "react";
import { fetchTrueCrypto } from "../../services/cryptoServce";
import AvatarImage from "../Image";

const DropdownIndicator = () => null;
const ClearIndicator = () => null;
const IndicatorSeparator = () => null;

const UpdateTransactionModal = ({
    isOpen,
    toggle,
    handleUpdate,
    onDataChange,
    onCopy,
    getFB,
    loading,
    getLoading,
    isMobile,
    isCopied,
    updateData,
    transactionData,
    feeStructure,
    textCopy,
    buyerSender,
    sellerSender,
}) => {
    const [cryptoOptions, setCryptoOptions] = useState([]);

    const getCrypto = useCallback(async () => {
        const res = await fetchTrueCrypto();
        setCryptoOptions(res.data);
    }, []);

    useEffect(() => {
        getCrypto();
    }, [getCrypto]);

    const handleAmountChange = async rawValueStr => {
        const numericValue = parseFloat(rawValueStr) || 0;

        let fee = 0;
        const feeItem = feeStructure.find(item => numericValue >= item.min && numericValue <= item.max);
        if (feeItem) {
            fee = feeItem.feeDefault;
        }

        const newAmount = rawValueStr.endsWith(".") ? rawValueStr : numericValue < 0 ? 0 : numericValue;

        await onDataChange({ amount: newAmount, fee: fee });
    };

    const handleNumericChange = e => {
        const { name } = e.target;
        let rawValue = e.target.value.replace(/,/g, "");
        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
            const numericValue = parseFloat(rawValue) || 0;
            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
            onDataChange({ [name]: newValue });
        }
    };
    return (
        <Modal isOpen={isOpen} toggle={toggle} className="modal-xl">
            <ModalHeader toggle={toggle}>
                <span style={{ fontWeight: "bold" }}>Chỉnh sửa giao dịch</span>
            </ModalHeader>
            <ModalBody onKeyDown={e => e.key === "Enter" && !loading && handleUpdate(e)}>
                <Row>
                    <Col md={6} xs={12}>
                        <Row className="mb-4">
                            <Col md={12}>
                                <Select
                                    value={
                                        cryptoOptions
                                            .map(c => ({
                                                value: c._id,
                                                label: c.platform,
                                            }))
                                            .find(option => option.value === updateData.cryptoId) || null
                                    }
                                    onChange={selected => onDataChange({ cryptoId: selected.value })}
                                    options={cryptoOptions.map(c => ({
                                        value: c._id,
                                        label: c.platform,
                                    }))}
                                    placeholder="Chọn ví"
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <Col md={4} xs={12} className={cx({ "pe-2": !isMobile, "mb-4": isMobile })}>
                                <Label>Số tiền</Label>
                                <Input
                                    type="text"
                                    name="amount"
                                    value={updateData.amount}
                                    onChange={e => {
                                        const rawValue = e.target.value.replace(/,/g, "");

                                        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                            handleAmountChange(rawValue);
                                        }
                                    }}
                                />
                            </Col>
                            <Col md={4} xs={12} className={cx({ "ps-2": !isMobile })}>
                                <Label>Phí</Label>
                                <Input type="text" name="fee" value={updateData.fee} onChange={handleNumericChange} />
                            </Col>
                            <Col md={4} xs={12} className={cx({ "ps-2": !isMobile })}>
                                <Label>Tiền tip</Label>
                                <Input type="text" name="bonus" value={updateData.bonus} onChange={handleNumericChange} />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <Col md={6} xs={12} className="pe-2">
                                <Input
                                    type="text"
                                    name="messengerId"
                                    id="messengerId"
                                    placeholder="Messenger ID"
                                    value={updateData.messengerId}
                                    onChange={e => onDataChange({ messengerId: e.target.value })}
                                />
                            </Col>
                            <Col md={6} xs={12} className="ps-2">
                                <Select
                                    value={
                                        typeFee
                                            .map(option => ({ value: option.value, label: option.name }))
                                            .find(option => option.value === updateData.typeFee) || null
                                    }
                                    onChange={selected => onDataChange({ typeFee: selected?.value })}
                                    options={typeFee.map(option => ({ value: option.value, label: option.name }))}
                                    placeholder="Chọn loại phí"
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4 align-items-center">
                            <Col xs="auto">
                                <Label for="isEncrypted" className="me-2 mb-0">
                                    Box mã hóa ?
                                </Label>
                            </Col>
                            <Col xs="auto">
                                <Input
                                    id="isEncrypted"
                                    type="checkbox"
                                    checked={updateData.isEncrypted}
                                    onChange={() => onDataChange({ isEncrypted: !updateData.isEncrypted })}
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <div>
                                <Label>Trạng thái: &nbsp;</Label>
                                <StatusBadge status={transactionData?.status} />
                            </div>
                        </Row>
                        <Row className="mb-4">
                            <Col md={12} xs={12}>
                                <Label>Tags của box</Label>
                            </Col>
                            <Col md={12} xs={12}>
                                <Select
                                    isMulti
                                    styles={customStyles}
                                    value={transformTags(transactionData?.boxId.tags || [])}
                                    placeholder="Tags ..."
                                    components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                    isDisabled
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <Col md={12} xs={12} style={{ position: "relative" }}>
                                <textarea rows={11} cols={10} className="form-control" value={textCopy} disabled />
                                <div style={{ position: "absolute", right: 8, top: 0 }}>
                                    <CopyToClipboard onCopy={onCopy} text={textCopy}>
                                        <Button color="link">
                                            <FontAwesomeIcon icon={faCopy} color="#545cd8" size="lg" />
                                        </Button>
                                    </CopyToClipboard>
                                </div>
                                {isCopied ? <FormText color="success">Text has been copied.</FormText> : null}
                            </Col>
                        </Row>
                    </Col>
                    <Col md={6} xs={12}>
                        <Row className="mb-2 ms-2">
                            <Col md={12} xs={12}>
                                <Label>Bên mua</Label>
                            </Col>
                            <Col md={6} xs={6} className="pe-1">
                                <InputGroup>
                                    <Input value={buyerSender?.facebookId} disabled />
                                    <div
                                        className="input-group-text"
                                        role="button"
                                        onClick={() => buyerSender && !getLoading && getFB(buyerSender.facebookId)}>
                                        {getLoading ? <FontAwesomeIcon icon={faSpinner} pulse /> : <IoIosRefresh fontSize="18.7px" />}
                                    </div>
                                </InputGroup>
                            </Col>
                            <Col md={6} xs={6} className="ps-1">
                                <InputGroup>
                                    <Input value={buyerSender?.nameCustomer} disabled />
                                    <a
                                        className="input-group-text"
                                        style={{ padding: "0.1rem 0.44rem" }}
                                        href={`https://www.facebook.com/${buyerSender?.facebookId}`}
                                        rel="noreferrer"
                                        target="_blank">
                                        <AvatarImage
                                            src={buyerSender?.avatar || "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"}
                                            name={buyerSender?.nameCustomer}
                                            facebookId={buyerSender?.facebookId}
                                            size={29}
                                        />
                                    </a>
                                </InputGroup>
                            </Col>
                        </Row>
                        <Row className="mb-3 ms-2">
                            <Col md={12} xs={12}>
                                <Select isMulti styles={customStyles} value={transformTags(buyerSender?.tags || [])} isDisabled />
                            </Col>
                        </Row>
                        <Row className="mb-2 ms-2">
                            <Col md={12} xs={12}>
                                <Label>Bên bán</Label>
                            </Col>
                            <Col md={6} xs={6} className="pe-1">
                                <InputGroup>
                                    <Input value={sellerSender?.facebookId} disabled />
                                    <div
                                        className="input-group-text"
                                        role="button"
                                        onClick={() => sellerSender && !getLoading && getFB(sellerSender.facebookId)}>
                                        {getLoading ? <FontAwesomeIcon icon={faSpinner} pulse /> : <IoIosRefresh fontSize="18.7px" />}
                                    </div>
                                </InputGroup>
                            </Col>
                            <Col md={6} xs={6} className="ps-1">
                                <InputGroup>
                                    <Input value={sellerSender?.nameCustomer} disabled />
                                    <a
                                        className="input-group-text"
                                        style={{ padding: "0.1rem 0.44rem" }}
                                        href={`https://www.facebook.com/${sellerSender?.facebookId}`}
                                        rel="noreferrer"
                                        target="_blank">
                                        <AvatarImage
                                            src={sellerSender?.avatar || "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"}
                                            name={sellerSender?.nameCustomer}
                                            facebookId={sellerSender?.facebookId}
                                            size={29}
                                        />
                                    </a>
                                </InputGroup>
                            </Col>
                        </Row>
                        <Row className="mb-3 ms-2">
                            <Col md={12} xs={12}>
                                <Select isMulti styles={customStyles} value={transformTags(sellerSender?.tags || [])} isDisabled />
                            </Col>
                        </Row>
                    </Col>
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="link" onClick={toggle}>
                    Cancel
                </Button>
                <a href={`/crypto-box/${transactionData?.boxId._id ? transactionData?.boxId._id : transactionData?.boxId}`} className="btn btn-secondary">
                    Chi tiết box
                </a>
                <Button color="primary" onClick={handleUpdate} disabled={loading}>
                    {loading ? "Đang cập nhật..." : "Cập nhật"}
                </Button>{" "}
            </ModalFooter>
        </Modal>
    );
};

export default UpdateTransactionModal;
