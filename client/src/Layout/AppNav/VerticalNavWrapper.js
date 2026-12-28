import React, { Component, Fragment } from "react";
import { withRouter } from "react-router-dom";
import { connect } from "react-redux";
import MetisMenu from "react-metismenu";
import { setEnableMobileMenu } from "../../reducers/ThemeOptions";
import { CryptoManageNav, DashboardNav, InfoNav, ManageNav, SettingNav } from "./NavItems";

class Nav extends Component {
    state = {};

    toggleMobileSidebar = () => {
        let { enableMobileMenu, setEnableMobileMenu } = this.props;
        setEnableMobileMenu(!enableMobileMenu);
    };

    render() {
        const { user } = this.props;

        let filteredDashboardNav = DashboardNav.filter(item => {
            if (item.label === "Thống kê chung") {
                return user?.is_admin === 1;
            }
            return true;
        });

        let filteredManageNav = ManageNav.filter(item => {
            return true;
        });

        let filteredInfoNav = InfoNav.filter(item => {
            if (item.label === "Log giao dịch") {
                return user?.is_admin === 1;
            }
            return true;
        });

        let filteredSettingNav = SettingNav.filter(item => {
            if (item.label === "Phân quyền hệ thống") {
                return user?.is_admin === 1;
            }
            return true;
        });

        if (user?.is_admin !== 1) {
            const filteredNav3 = filteredSettingNav[0].content.filter(item => {
                if (
                    item.label === "Cấu hình ngân hàng" ||
                    item.label === "Cấu hình ví crypto" ||
                    item.label === "Các loại crypto" ||
                    item.label === "Cấu hình phí" ||
                    item.label === "Cấu hình phí crypto" ||
                    item.label === "Các câu trả lời nhanh" ||
                    item.label === "Tags"
                ) {
                    return user?.is_admin === 1;
                }
                return true;
            });

            filteredSettingNav[0].content = filteredNav3;
        }

        return (
            <Fragment>
                <h5 className="app-sidebar__heading">Dashboard</h5>
                <MetisMenu
                    content={filteredDashboardNav}
                    onSelected={this.toggleMobileSidebar}
                    activeLinkFromLocation
                    className="vertical-nav-menu"
                    iconNamePrefix=""
                    classNameStateIcon="pe-7s-angle-down"
                />

                <h5 className="app-sidebar__heading">Quản lý</h5>
                <MetisMenu
                    content={filteredManageNav}
                    onSelected={this.toggleMobileSidebar}
                    activeLinkFromLocation
                    className="vertical-nav-menu"
                    iconNamePrefix=""
                    classNameStateIcon="pe-7s-angle-down"
                />
                <h5 className="app-sidebar__heading">Quản lý giao dịch crypto</h5>
                <MetisMenu
                    content={CryptoManageNav}
                    onSelected={this.toggleMobileSidebar}
                    activeLinkFromLocation
                    className="vertical-nav-menu"
                    iconNamePrefix=""
                    classNameStateIcon="pe-7s-angle-down"
                />
                <h5 className="app-sidebar__heading">Quản lý dữ liệu</h5>
                <MetisMenu
                    content={filteredInfoNav}
                    onSelected={this.toggleMobileSidebar}
                    activeLinkFromLocation
                    className="vertical-nav-menu"
                    iconNamePrefix=""
                    classNameStateIcon="pe-7s-angle-down"
                />
                <h5 className="app-sidebar__heading">Cài đặt</h5>
                <MetisMenu
                    content={filteredSettingNav}
                    onSelected={this.toggleMobileSidebar}
                    activeLinkFromLocation
                    className="vertical-nav-menu"
                    iconNamePrefix=""
                    classNameStateIcon="pe-7s-angle-down"
                />
                {/* <h5 className="app-sidebar__heading">Anti Scammer</h5>
                <MetisMenu
                    content={antiScammerNav}
                    onSelected={this.toggleMobileSidebar}
                    activeLinkFromLocation
                    className="vertical-nav-menu"
                    iconNamePrefix=""
                    classNameStateIcon="pe-7s-angle-down"
                /> */}
            </Fragment>
        );
    }

    isPathActive(path) {
        return this.props.location.pathname.startsWith(path);
    }
}
const mapStateToProps = state => ({
    enableMobileMenu: state.ThemeOptions.enableMobileMenu,
    user: state.user.user,
});

const mapDispatchToProps = dispatch => ({
    setEnableMobileMenu: enable => dispatch(setEnableMobileMenu(enable)),
});
export default connect(mapStateToProps, mapDispatchToProps)(withRouter(Nav));
