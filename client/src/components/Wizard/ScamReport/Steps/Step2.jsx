import React, { Fragment, Component } from "react";
import { Row, Col, FormGroup, Label, Input, Button, Badge, Spinner } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import {
    extractYouTubeChannelId,
    extractFacebookUid,
    extractInstagramUserId,
    extractThreadsUserId,
    extractTwitterUserId,
    extractTikTokUserId,
} from "../../../../services/getInfoService";

const SOCIAL_PLATFORMS = [
    { value: "uidFbs", label: "Facebook UID", urlPattern: /facebook\.com|fb\.com|fb\.me/i },
    { value: "uidGroupsFbs", label: "Facebook Group UID", urlPattern: /facebook\.com\/groups/i },
    { value: "uidInstagram", label: "Instagram UID", urlPattern: /instagram\.com|instagr\.am/i },
    { value: "uidThreads", label: "Threads UID", urlPattern: /threads\.net/i },
    { value: "uidTwitter", label: "Twitter/X UID", urlPattern: /twitter\.com|x\.com/i },
    { value: "uidTikTok", label: "TikTok UID", urlPattern: /tiktok\.com/i },
    { value: "uidYoutube", label: "YouTube UID", urlPattern: /youtube\.com|youtu\.be/i },
];

class BankSelector extends Component {
    state = {
        banks: [],
        loading: true,
        selectedBank: "",
        accountNumber: "",
        accountName: "",
        searchTerm: "",
        showDropdown: false,
    };

    componentDidMount() {
        this.fetchBanks();
    }

    fetchBanks = async () => {
        try {
            const response = await fetch("https://api.app.uytinmang.vn/v1/api/bank");
            const data = await response.json();
            this.setState({ banks: data, loading: false });
        } catch (error) {
            console.error("Error fetching banks:", error);
            this.setState({ loading: false });
        }
    };

    handleAddBank = () => {
        const { selectedBank, accountNumber, accountName, banks } = this.state;
        if (!selectedBank || !accountNumber || !accountName) {
            alert("Vui lòng điền đầy đủ thông tin ngân hàng");
            return;
        }

        const bank = banks.find(b => b.bankCode === selectedBank);
        const stkData = JSON.stringify({
            bankCode: selectedBank,
            stk: accountNumber,
            name: accountName,
        });

        this.props.onAdd(stkData);
        this.setState({ selectedBank: "", accountNumber: "", accountName: "", searchTerm: "" });
    };

    handleSearchChange = e => {
        const searchTerm = e.target.value;
        this.setState({ searchTerm, showDropdown: true });
    };

    handleSelectBank = bank => {
        this.setState({
            selectedBank: bank.bankCode,
            searchTerm: `${bank.short_name} - ${bank.bankName}`,
            showDropdown: false,
        });
    };

    getFilteredBanks = () => {
        const { banks, searchTerm } = this.state;
        if (!searchTerm) return banks;

        const term = searchTerm.toLowerCase();
        return banks.filter(
            bank =>
                bank.bankName.toLowerCase().includes(term) ||
                bank.short_name.toLowerCase().includes(term) ||
                bank.bankCode.toLowerCase().includes(term)
        );
    };

    getSelectedBankLogo = () => {
        const { banks, selectedBank } = this.state;
        const bank = banks.find(b => b.bankCode === selectedBank);
        return bank?.logo || null;
    };

    render() {
        const { loading, selectedBank, accountNumber, accountName, searchTerm, showDropdown } = this.state;
        const filteredBanks = this.getFilteredBanks();
        const selectedBankLogo = this.getSelectedBankLogo();

        return (
            <div className="border p-3 rounded mb-3">
                <Row>
                    <Col lg={4} md={6} sm={12}>
                        <FormGroup style={{ position: "relative" }}>
                            <Label>Chọn ngân hàng</Label>
                            <Input
                                type="text"
                                value={searchTerm}
                                onChange={this.handleSearchChange}
                                onFocus={() => this.setState({ showDropdown: true })}
                                onBlur={() => setTimeout(() => this.setState({ showDropdown: false }), 200)}
                                placeholder="Tìm kiếm ngân hàng..."
                                disabled={loading}
                            />
                            {showDropdown && filteredBanks.length > 0 && (
                                <div
                                    style={{
                                        position: "absolute",
                                        top: "100%",
                                        left: 0,
                                        right: 0,
                                        maxHeight: "250px",
                                        overflowY: "auto",
                                        backgroundColor: "white",
                                        border: "1px solid #ced4da",
                                        borderRadius: "4px",
                                        zIndex: 1000,
                                        marginTop: "2px",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                                    }}>
                                    {filteredBanks.map(bank => (
                                        <div
                                            key={bank._id}
                                            onClick={() => this.handleSelectBank(bank)}
                                            style={{
                                                padding: "8px 12px",
                                                cursor: "pointer",
                                                borderBottom: "1px solid #f0f0f0",
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "10px",
                                            }}
                                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = "#f8f9fa")}
                                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = "white")}>
                                            <img src={bank.logo} alt={bank.short_name} style={{ height: "24px", width: "auto" }} />
                                            <span>
                                                {bank.short_name} - {bank.bankName}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </FormGroup>
                    </Col>

                    <Col md={selectedBank ? 3 : 3}>
                        <FormGroup>
                            <Label>Số tài khoản</Label>
                            <Input
                                type="text"
                                value={accountNumber}
                                onChange={e => this.setState({ accountNumber: e.target.value })}
                                placeholder="Nhập STK"
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        this.handleAddBank();
                                    }
                                }}
                            />
                        </FormGroup>
                    </Col>
                    <Col lg={selectedBank ? 3 : 3} md={selectedBank ? 3 : 6} sm={12}>
                        <FormGroup>
                            <Label>Tên tài khoản</Label>
                            <Input
                                type="text"
                                value={accountName}
                                onChange={e => this.setState({ accountName: e.target.value })}
                                placeholder="Nhập tên TK"
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        this.handleAddBank();
                                    }
                                }}
                            />
                        </FormGroup>
                    </Col>
                    <Col md={2} className="d-flex align-items-end">
                        <FormGroup className="w-100">
                            <Button color="primary" onClick={this.handleAddBank} block>
                                <FontAwesomeIcon icon={faPlus} /> Thêm
                            </Button>
                        </FormGroup>
                    </Col>
                </Row>
            </div>
        );
    }
}

export default class Step2 extends Component {
    state = {
        tempNameValue: "",
        selectedSocialPlatform: "",
        tempInputValue: "",
        tempPhoneValue: "",
        tempWebValue: "",
        isLoadingId: false,
    };

    // Kiểm tra xem input có phải là URL không
    isUrl = input => {
        return input.includes("http://") || input.includes("https://") || input.includes("www.") || input.includes(".com");
    };

    // Lấy ID từ link dựa trên platform
    getIdFromLink = async (platform, link) => {
        try {
            switch (platform) {
                case "uidFbs":
                case "uidGroupsFbs":
                    return await extractFacebookUid(link);
                case "uidInstagram":
                    return await extractInstagramUserId(link);
                case "uidThreads":
                    return await extractThreadsUserId(link);
                case "uidTwitter":
                    return await extractTwitterUserId(link);
                case "uidTikTok":
                    return await extractTikTokUserId(link);
                case "uidYoutube":
                    return await extractYouTubeChannelId(link);
                default:
                    return null;
            }
        } catch (error) {
            console.error("Error extracting ID:", error);
            return null;
        }
    };

    addToArray = async key => {
        const { formData, updateFormData } = this.props;
        const { tempInputValue } = this.state;

        if (!tempInputValue.trim()) return;

        let finalValue = tempInputValue.trim();

        // Kiểm tra xem input có phải là URL không
        if (this.isUrl(finalValue)) {
            this.setState({ isLoadingId: true });
            try {
                const extractedId = await this.getIdFromLink(key, finalValue);
                if (extractedId) {
                    finalValue = extractedId;
                } else {
                    alert("Không thể lấy ID từ link. Vui lòng kiểm tra lại link hoặc nhập ID trực tiếp.");
                    this.setState({ isLoadingId: false });
                    return;
                }
            } catch (error) {
                alert("Có lỗi xảy ra khi lấy ID từ link.");
                this.setState({ isLoadingId: false });
                return;
            } finally {
                this.setState({ isLoadingId: false });
            }
        }

        const currentArray = formData[key] || [];
        updateFormData(key, [...currentArray, finalValue]);
        this.setState({ tempInputValue: "", selectedSocialPlatform: "" });
    };

    removeFromArray = (key, index) => {
        const { formData, updateFormData } = this.props;
        const currentArray = formData[key] || [];
        const newArray = currentArray.filter((_, i) => i !== index);
        updateFormData(key, newArray);
    };

    addName = () => {
        const { formData, updateFormData } = this.props;
        const { tempNameValue } = this.state;

        if (!tempNameValue.trim()) return;

        updateFormData("name", [...formData.name, tempNameValue.trim()]);
        this.setState({ tempPhoneValue: "" });
    };

    addPhone = () => {
        const { formData, updateFormData } = this.props;
        const { tempPhoneValue } = this.state;

        if (!tempPhoneValue.trim()) return;

        updateFormData("phones", [...formData.phones, tempPhoneValue.trim()]);
        this.setState({ tempPhoneValue: "" });
    };

    addWeb = () => {
        const { formData, updateFormData } = this.props;
        const { tempWebValue } = this.state;

        if (!tempWebValue.trim()) return;

        updateFormData("web", [...formData.web, tempWebValue.trim()]);
        this.setState({ tempWebValue: "" });
    };

    addBank = stkData => {
        const { formData, updateFormData } = this.props;
        updateFormData("stkIds", [...formData.stkIds, stkData]);
    };

    renderSocialMediaInput = () => {
        const { selectedSocialPlatform, tempInputValue, isLoadingId } = this.state;

        return (
            <Row className="mb-3">
                <Col lg={4} md={4} sm={12}>
                    <FormGroup>
                        <Label>Loại mạng xã hội</Label>
                        <Input
                            type="select"
                            value={selectedSocialPlatform}
                            onChange={e =>
                                this.setState({
                                    selectedSocialPlatform: e.target.value,
                                    tempInputValue: "",
                                })
                            }>
                            <option value="">-- Chọn loại --</option>
                            {SOCIAL_PLATFORMS.map(platform => (
                                <option key={platform.value} value={platform.value}>
                                    {platform.label}
                                </option>
                            ))}
                        </Input>
                    </FormGroup>
                </Col>
                <Col lg={6} md={5} sm={12}>
                    <FormGroup>
                        <Label>UID / ID hoặc Link</Label>
                        <Input
                            type="text"
                            value={tempInputValue}
                            onChange={e => this.setState({ tempInputValue: e.target.value })}
                            placeholder={
                                selectedSocialPlatform
                                    ? `Nhập ID hoặc Link ${SOCIAL_PLATFORMS.find(p => p.value === selectedSocialPlatform)?.label}`
                                    : "Chọn loại mạng xã hội trước"
                            }
                            disabled={!selectedSocialPlatform || isLoadingId}
                            onKeyDown={e => {
                                if (e.key === "Enter" && selectedSocialPlatform && !isLoadingId) {
                                    e.preventDefault();
                                    this.addToArray(selectedSocialPlatform);
                                }
                            }}
                        />
                        {isLoadingId && <small className="text-info">Đang lấy ID từ link...</small>}
                    </FormGroup>
                </Col>
                <Col lg={2} md={3} sm={12} className="d-flex align-items-end">
                    <FormGroup className="w-100">
                        <Button
                            color="primary"
                            onClick={() => this.addToArray(selectedSocialPlatform)}
                            block
                            disabled={!selectedSocialPlatform || !tempInputValue.trim() || isLoadingId}>
                            {isLoadingId ? <Spinner size="sm" /> : <FontAwesomeIcon icon={faPlus} />} {isLoadingId ? "Đang xử lý..." : "Thêm"}
                        </Button>
                    </FormGroup>
                </Col>
            </Row>
        );
    };

    render() {
        const { formData, updateFormData } = this.props;
        const { selectedSocialPlatform, tempPhoneValue, tempWebValue } = this.state;

        return (
            <Fragment>
                <div className="form-wizard-content">
                    <h5 className="mb-4">Thông tin Scammer</h5>

                    <FormGroup>
                        <Label for="scammerName">Tên Scammer</Label>
                        <Input
                            type="text"
                            name="name"
                            id="scammerName"
                            placeholder="Nhập tên scammer"
                            value={formData.name}
                            onChange={e => updateFormData("name", e.target.value)}
                        />
                    </FormGroup>

                    <hr className="my-4" />
                    <h6 className="mb-3">Mạng xã hội</h6>

                    {this.renderSocialMediaInput()}

                    {SOCIAL_PLATFORMS.map(platform => {
                        const items = formData[platform.value] || [];
                        if (items.length === 0) return null;

                        return (
                            <div key={platform.value} className="mb-2 d-flex align-items-center flex-wrap">
                                <span className="fw-bold me-2" style={{ minWidth: "150px" }}>
                                    <i className="pe-7s-id me-1"></i>
                                    {platform.label}:
                                </span>
                                <div className="d-flex flex-wrap gap-2">
                                    {items.map((item, index) => (
                                        <Button className="pe-1" color="light">
                                            {item}
                                            <span
                                                className="badge rounded-pill bg-light badge-hover"
                                                onClick={() => this.removeFromArray(platform.value, index)}>
                                                <FontAwesomeIcon icon={faTimes} />
                                            </span>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        );
                    })}

                    <hr className="my-4" />
                    <h6 className="mb-3">Số điện thoại</h6>

                    <Row>
                        <Col lg={10} md={9} sm={12}>
                            <FormGroup>
                                <Input
                                    type="text"
                                    value={tempPhoneValue}
                                    onChange={e => this.setState({ tempPhoneValue: e.target.value })}
                                    placeholder="Nhập số điện thoại"
                                    onKeyDown={e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            this.addPhone();
                                        }
                                    }}
                                />
                            </FormGroup>
                        </Col>
                        <Col lg={2} md={3} sm={12}>
                            <Button color="primary" onClick={this.addPhone} block>
                                <FontAwesomeIcon icon={faPlus} /> Thêm
                            </Button>
                        </Col>
                    </Row>

                    {formData.phones.length > 0 && (
                        <div className="mb-3">
                            <div className="d-flex flex-wrap gap-2">
                                {formData.phones.map((phone, index) => (
                                    <Button className="pe-1" color="light">
                                        {phone}
                                        <span
                                            className="badge rounded-pill bg-light badge-hover"
                                            onClick={() => this.removeFromArray("phones", index)}>
                                            <FontAwesomeIcon icon={faTimes} />
                                        </span>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <hr className="my-4" />
                    <h6 className="mb-3">Website</h6>

                    <Row>
                        <Col lg={10} md={9} sm={12}>
                            <FormGroup>
                                <Input
                                    type="text"
                                    value={tempWebValue}
                                    onChange={e => this.setState({ tempWebValue: e.target.value })}
                                    placeholder="Nhập URL website"
                                    onKeyDown={e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            this.addWeb();
                                        }
                                    }}
                                />
                            </FormGroup>
                        </Col>
                        <Col lg={2} md={3} sm={12}>
                            <Button color="primary" onClick={this.addWeb} block>
                                <FontAwesomeIcon icon={faPlus} /> Thêm
                            </Button>
                        </Col>
                    </Row>

                    {formData.web.length > 0 && (
                        <div className="mb-3">
                            <div className="d-flex flex-wrap gap-2">
                                {formData.web.map((url, index) => (
                                    <Button className="pe-1" color="light">
                                        {url}
                                        <span className="badge rounded-pill bg-light badge-hover" onClick={() => this.removeFromArray("web", index)}>
                                            <FontAwesomeIcon icon={faTimes} />
                                        </span>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <hr className="my-4" />
                    <h6 className="mb-3">Tài khoản ngân hàng</h6>

                    <BankSelector onAdd={this.addBank} />

                    {formData.stkIds.length > 0 && (
                        <div className="mb-3">
                            <Label className="fw-bold">Danh sách STK:</Label>
                            <div className="d-flex flex-wrap gap-2">
                                {formData.stkIds.map((stk, index) => {
                                    let stkData;
                                    try {
                                        stkData = JSON.parse(stk);
                                    } catch (e) {
                                        stkData = { bankCode: "N/A", stk: stk, name: "" };
                                    }
                                    return (
                                        <Button className="pe-1" color="light">
                                            {stkData.bankCode} - {stkData.stk} - {stkData.name}
                                            <span
                                                className="badge rounded-pill bg-light badge-hover"
                                                onClick={() => this.removeFromArray("stkIds", index)}>
                                                <FontAwesomeIcon icon={faTimes} />
                                            </span>
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </Fragment>
        );
    }
}
