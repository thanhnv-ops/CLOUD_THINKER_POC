import React, { Fragment, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import Select from "react-select";

import AppHeader from "../../Layout/AppHeader";
import AppSidebar from "../../Layout/AppSidebar";
import { Button, Card, CardBody, CardFooter, Col, Container, FormGroup, Input, Label, Row } from "reactstrap";
import { SERVER_URL } from "../../services/url";
import city3 from "../../assets/utils/images/dropdown-header/city3.jpg";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera, faPhone, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { faFacebook } from "@fortawesome/free-brands-svg-icons";
import { useSelector } from "react-redux";
import { updateProfileService, uploadAvatar } from "../../services/staffService";
import { fetchBankApi } from "../../services/bankApiService";
import { verifyToken } from "../../services/authService";

const Profile = () => {
    const staff = useSelector(state => state.user.user);

    const [input, setInput] = useState({
        name_staff: staff?.name_staff || "",
        phone_staff: staff?.phone_staff || "",
        address_staff: staff?.address_staff || "",
        birthday_staff: staff?.birthday_staff || "",
        gender_staff: staff?.gender_staff || 0,
        cccd_staff: staff?.cccd_staff || "",
        uid_facebook: staff?.uid_facebook || "",
        bankId: staff?.bankaccount?.bankId || "",
        stk: staff?.bankaccount?.stk || "",
    });

    const [avatar, setAvatar] = useState(staff?.avatar);
    const [uploading, setUploading] = useState(false);
    const [bankaccounts, setBankAccounts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [tokenState] = useState(localStorage.getItem("token"));

    const getBankAccounts = async () => {
        try {
            const response = await fetchBankApi();
            setBankAccounts(response.data);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        getBankAccounts();

        const checkAuth = async () => {
            try {
                const userData = await verifyToken(tokenState);
                setInput({
                    name_staff: userData.user.name_staff || "",
                    phone_staff: userData.user.phone_staff || "",
                    address_staff: userData.user.address_staff || "",
                    birthday_staff: userData.user.birthday_staff || "",
                    gender_staff: userData.user.gender_staff || 0,
                    cccd_staff: userData.user.cccd_staff || "",
                    uid_facebook: userData.user.uid_facebook || "",
                    bankId: userData.user.bankaccount?.bankId || "",
                    stk: userData.user.bankaccount?.stk || "",
                });
            } catch (error) {
                console.error("Error checking authentication:", error);
            }
        };

        checkAuth();
    }, [tokenState]);

    const { getRootProps, getInputProps } = useDropzone({
        onDrop: async acceptedFiles => {
            setUploading(true);
            const file = acceptedFiles[0];
            const formData = new FormData();
            formData.append("image", file);

            try {
                const response = await uploadAvatar(formData);

                setAvatar(response.data.avatar);
            } catch (error) {
                console.error("Error uploading avatar:", error);
            } finally {
                setUploading(false);
            }
        },
    });

    const handleSave = async () => {
        try {
            setLoading(true);
            const response = await updateProfileService(input);
            setInput({
                ...input,
                name_staff: response.data.name_staff,
                phone_staff: response.data.phone_staff,
                address_staff: response.data.address_staff,
                birthday_staff: response.data.birthday_staff,
                gender_staff: response.data.gender_staff,
                cccd_staff: response.data.cccd_staff,
                uid_facebook: response.data.uid_facebook,
                bank: response.data.bankaccount.bank,
                stk: response.data.bankaccount.stk,
            });
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    return (
        <Fragment>
            <AppHeader />
            <div className="app-main">
                <AppSidebar />
                <div className="app-main__outer">
                    <div className="app-main__inner" style={{ padding: "0.5em" }}>
                        <Container fluid>
                            <div className="dropdown-menu-header" style={{ borderRadius: "0.25rem", overflow: "hidden", zIndex: 0 }}>
                                <div className="dropdown-menu-header-inner bg-primary">
                                    <div
                                        className="menu-header-image opacity-2"
                                        style={{
                                            backgroundImage: "url(" + city3 + ")",
                                        }}
                                    />
                                    <div className="menu-header-content text-start">
                                        <div className="widget-content p-0">
                                            <div className="widget-content-wrapper">
                                                <div className="widget-content-left me-3">
                                                    <div
                                                        {...getRootProps()}
                                                        className="dropzone"
                                                        style={{ position: "relative", borderRadius: "50%", overflow: "hidden" }}>
                                                        <img
                                                            className="rounded-circle"
                                                            src={`${SERVER_URL}${avatar ? avatar : "/images/avatars/avatar.jpg"}`}
                                                            alt=""
                                                            style={{ width: 60, height: 60, objectFit: "cover", position: "relative" }}
                                                        />
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                bottom: 0,
                                                                right: 0,
                                                                backgroundColor: "rgba(0, 0, 0, 0.5)",
                                                                padding: "5px",
                                                                borderRadius: "50%",
                                                                width: "60px",
                                                                display: "flex",
                                                                justifyContent: "center",
                                                                alignItems: "center",
                                                            }}>
                                                            {uploading ? (
                                                                <FontAwesomeIcon icon={faSpinner} spin />
                                                            ) : (
                                                                <FontAwesomeIcon icon={faCamera} />
                                                            )}
                                                        </div>
                                                        <input {...getInputProps()} type="file" accept="image/*" style={{ display: "none" }} />
                                                    </div>
                                                </div>
                                                <div className="widget-content-left">
                                                    <div className="widget-heading" style={{ fontSize: "18px" }}>
                                                        {staff?.name_staff}
                                                    </div>
                                                    <div className="widget-subheading opacity-8" style={{ fontSize: "15px" }}>
                                                        {staff?.email}
                                                    </div>
                                                </div>
                                                <div className="widget-content-right">
                                                    <a
                                                        href={`tel:${staff?.phone_staff ? staff?.phone_staff : ""}`}
                                                        rel="noreferrer"
                                                        target="_blank"
                                                        className="btn btn-success me-2">
                                                        <FontAwesomeIcon icon={faPhone} size="lg" />
                                                    </a>
                                                    <a
                                                        href={`https://www.facebook.com/${staff?.uid_facebook ? staff?.uid_facebook : ""}`}
                                                        rel="noreferrer"
                                                        target="_blank"
                                                        className="btn btn-info me-2">
                                                        <FontAwesomeIcon icon={faFacebook} size="lg" />
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <Card className="main-card mb-3">
                                <CardBody>
                                    <Col md={8} className="mx-auto">
                                        <Row>
                                            <Col xs="6">
                                                <FormGroup>
                                                    <Label for="exampleEmail">Email</Label>
                                                    <Input type="email" name="email" id="exampleEmail" value={staff?.email} disabled />
                                                </FormGroup>
                                            </Col>
                                            <Col xs="6">
                                                <FormGroup>
                                                    <Label for="name_staff">Họ tên</Label>
                                                    <Input
                                                        type="text"
                                                        name="name_staff"
                                                        id="name_staff"
                                                        value={input.name_staff}
                                                        onChange={e => setInput({ ...input, name_staff: e.target.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col xs="6">
                                                <FormGroup>
                                                    <Label for="phone_staff">Số điện thoại</Label>
                                                    <Input
                                                        type="text"
                                                        name="phone_staff"
                                                        id="phone_staff"
                                                        value={input.phone_staff}
                                                        onChange={e => setInput({ ...input, phone_staff: e.target.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                            <Col xs="6">
                                                <FormGroup>
                                                    <Label for="cccd_staff">CCCD</Label>
                                                    <Input
                                                        type="text"
                                                        name="cccd_staff"
                                                        id="cccd_staff"
                                                        value={input.cccd_staff}
                                                        onChange={e => setInput({ ...input, cccd_staff: e.target.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col xs="6">
                                                <FormGroup>
                                                    <Label for="uid_facebook">UID Facebook</Label>
                                                    <Input
                                                        type="text"
                                                        name="uid_facebook"
                                                        id="uid_facebook"
                                                        value={input.uid_facebook}
                                                        onChange={e => setInput({ ...input, uid_facebook: e.target.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                            <Col xs="6">
                                                <FormGroup>
                                                    <Label for="birthday_staff">Ngày sinh</Label>
                                                    <Input
                                                        type="date"
                                                        name="birthday_staff"
                                                        id="birthday_staff"
                                                        value={input.birthday_staff}
                                                        onChange={e => setInput({ ...input, birthday_staff: e.target.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col xs="12">
                                                <FormGroup>
                                                    <Label for="address_staff">Địa chỉ</Label>
                                                    <Input
                                                        type="text"
                                                        name="address_staff"
                                                        id="address_staff"
                                                        value={input.address_staff}
                                                        onChange={e => setInput({ ...input, address_staff: e.target.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col xs="12">
                                                <FormGroup>
                                                    <Label for="gender_staff">Giới tính</Label>
                                                    <Select
                                                        value={
                                                            [
                                                                { value: 1, label: "Nam" },
                                                                { value: 2, label: "Nữ" },
                                                                { value: 3, label: "Khác" },
                                                            ].find(option => option.value === input.gender_staff) || null
                                                        }
                                                        options={[
                                                            { value: 1, label: "Nam" },
                                                            { value: 2, label: "Nữ" },
                                                            { value: 3, label: "Khác" },
                                                        ]}
                                                        placeholder="Chọn giới tính"
                                                        onChange={e => setInput({ ...input, gender_staff: e.value })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col xs={6}>
                                                <Label>Ngân hàng nhận lương</Label>
                                                <Select
                                                    value={
                                                        bankaccounts
                                                            .map(bank => ({ value: bank._id, label: bank.bankName }))
                                                            .find(option => option.value === input.bankId) || null
                                                    }
                                                    onChange={selected => {
                                                        setInput({ ...input, bankId: selected.value });
                                                    }}
                                                    options={bankaccounts.map(bank => ({
                                                        value: bank._id,
                                                        label: bank.bankName,
                                                    }))}
                                                    placeholder="Chọn ngân hàng"
                                                />
                                            </Col>
                                            <Col xs={6}>
                                                <FormGroup>
                                                    <Label for="stk">Số tài khoản nhận lương</Label>
                                                    <Input
                                                        type="text"
                                                        name="stk"
                                                        id="stk"
                                                        value={input.stk}
                                                        onChange={e => setInput({ ...input, stk: e.target.value.replace(/[^a-zA-Z0-9]/g, "") })}
                                                    />
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                    </Col>
                                </CardBody>
                                <CardFooter className="d-block text-center">
                                    <Button size="lg" color="success" onClick={handleSave} disabled={loading}>
                                        {loading ? "Đang lưu..." : "Lưu"}
                                    </Button>
                                </CardFooter>
                            </Card>
                        </Container>
                    </div>
                </div>
            </div>
        </Fragment>
    );
};

export default Profile;
