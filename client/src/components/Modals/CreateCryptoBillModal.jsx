import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Row, Col, Label } from "reactstrap";
import Select from "react-select";
import { CopyToClipboard } from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy } from "@fortawesome/free-solid-svg-icons";
import CryptoBillForm from "../Forms/CryptoBillForm";
import { useCallback, useEffect, useState } from "react";
import { fetchCurrencies } from "../../services/currencyService";
import { cryptoNum } from "../../utils/variables";

// Giả định các hằng số này được import từ nơi khác
const customStyles = {};
const DropdownIndicator = () => null,
    ClearIndicator = () => null,
    IndicatorSeparator = () => null;

const CreateCryptoBillModal = ({
    // Props cho Modal
    isOpen,
    toggle,
    loading,

    // Props cho dữ liệu & handlers
    boxAmount,
    tags,
    updateTagData,
    onUpdateTagChange,

    isBuyerToggleOn,
    isSellerToggleOn,
    onBuyerToggle,
    onSellerToggle,

    buyerData,
    sellerData,
    onPartyDataChange,

    buyerSender,
    sellerSender,
    getLoading,
    onRefreshFb,

    buyerScam,
    sellerScam,

    onCreateBill,
    onSwitch,
}) => {
    const [currencies, setCurrency] = useState([]);
    const getCurrrencies = useCallback(async () => {
        const res = await fetchCurrencies();
        setCurrency(res.data);
    }, []);
    useEffect(() => {
        getCurrrencies();
    }, [getCurrrencies]);
    const handleKeyDown = e => {
        if (e.key === "Enter" && !loading) {
            onCreateBill(e);
        }
    };

    return (
        <Modal isOpen={isOpen} toggle={toggle} className="modal-xl" style={{ marginTop: "10rem" }}>
            <ModalHeader toggle={toggle}>Tạo bill thanh khoản</ModalHeader>
            <ModalBody className="p-4" onKeyDown={handleKeyDown}>
                {/* Phần header thông tin box */}
                <Row className="mb-3">
                    <div className="card-border mb-3 card card-body border-primary">
                        <Row>
                            <Col md={6} xs={12}>
                                <h5>
                                    Số tiền thanh khoản còn lại:&nbsp;
                                    <span className="fw-bold text-danger">{boxAmount / cryptoNum} USDT</span>
                                    <CopyToClipboard text={`${boxAmount / cryptoNum}`}>
                                        <button type="button" className="btn btn-success ms-1">
                                            <FontAwesomeIcon icon={faCopy} />
                                        </button>
                                    </CopyToClipboard>
                                </h5>
                            </Col>
                            {updateTagData && (
                                <Col md={6} xs={12}>
                                    <Row>
                                        <Col md={4} xs={4}>
                                            <Label>Tags của box</Label>
                                        </Col>
                                        <Col md={8} xs={8} style={{ zIndex: 12 }}>
                                            <Select
                                                isMulti
                                                options={tags}
                                                styles={customStyles}
                                                value={updateTagData.tags}
                                                onChange={onUpdateTagChange}
                                                placeholder="Tags ..."
                                                components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                            />
                                        </Col>
                                    </Row>
                                </Col>
                            )}
                        </Row>
                    </div>
                </Row>

                {/* Phần form cho các bên */}
                <Row>
                    {/* Form BÊN MUA */}
                    <CryptoBillForm
                        partyType="buyer"
                        partyData={buyerData}
                        partySender={buyerSender}
                        isToggleOn={isBuyerToggleOn}
                        onToggleClick={onBuyerToggle}
                        onDataChange={onPartyDataChange}
                        onRefreshFb={onRefreshFb}
                        getLoading={getLoading}
                        isScam={buyerScam}
                        tags={tags}
                        customStyles={customStyles}
                        onTagChange={value => onUpdateTagChange({ ...updateTagData, buyerTags: value })}
                        currencies={currencies}
                    />

                    {/* Form BÊN BÁN */}
                    <CryptoBillForm
                        partyType="seller"
                        partyData={sellerData}
                        partySender={sellerSender}
                        isToggleOn={isSellerToggleOn}
                        onToggleClick={onSellerToggle}
                        onDataChange={onPartyDataChange}
                        onRefreshFb={onRefreshFb}
                        getLoading={getLoading}
                        isScam={sellerScam}
                        tags={tags}
                        customStyles={customStyles}
                        onTagChange={value => onUpdateTagChange({ ...updateTagData, sellerTags: value })}
                        currencies={currencies}
                    />
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="link" onClick={toggle}>
                    Hủy
                </Button>
                <Button color="secondary" onClick={onSwitch} disabled={loading}>
                    Đảo
                </Button>
                <Button color="primary" onClick={onCreateBill} disabled={loading}>
                    {loading ? "Đang tạo..." : "Tạo"}
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default CreateCryptoBillModal;
