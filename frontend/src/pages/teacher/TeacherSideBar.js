import * as React from 'react';
import { Divider, ListItemButton, ListItemIcon, ListItemText, ListSubheader } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';

import HomeIcon from '@mui/icons-material/Home';
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import AutoGraphOutlinedIcon from '@mui/icons-material/AutoGraphOutlined';
import { useSelector } from 'react-redux';
import { getTeacherMobileNavValue } from './TeacherMobileShell';

const TeacherSideBar = () => {
    const { currentUser } = useSelector((state) => state.user);
    const className = typeof currentUser?.teachSclass === "object"
        ? currentUser.teachSclass?.sclassName ||
          currentUser.teachSclass?.className ||
          currentUser.teachSclass?.name
        : null;
    const classLabel = className || "已分配班级";

    const location = useLocation();
    const isActive = (path) => location.pathname === path || location.pathname.startsWith(`${path}/`);
    const mobileNavValue = getTeacherMobileNavValue(location.pathname);
    return (
        <>
            <React.Fragment>
                <ListSubheader component="div" inset>
                    老师端
                </ListSubheader>
                <ListItemButton component={Link} to="/Teacher/dashboard">
                    <ListItemIcon>
                        <HomeIcon color={location.pathname === "/" || location.pathname === "/Teacher/dashboard" ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="课表" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Teacher/classes">
                    <ListItemIcon>
                        <ClassOutlinedIcon color={mobileNavValue === "/Teacher/classes" || mobileNavValue === "/Teacher/class" ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="班级" secondary={classLabel} />
                </ListItemButton>
                <ListItemButton component={Link} to="/Teacher/growth">
                    <ListItemIcon>
                        <AutoGraphOutlinedIcon color={mobileNavValue === "/Teacher/growth" ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="成长" />
                </ListItemButton>
            </React.Fragment>
            <Divider sx={{ my: 1 }} />
            <React.Fragment>
                <ListSubheader component="div" inset>
                    课堂工具
                </ListSubheader>
                <ListItemButton component={Link} to="/Teacher/training-record">
                    <ListItemIcon>
                        <AssignmentOutlinedIcon color={isActive("/Teacher/training-record") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="写本节反馈" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Teacher/private-lesson-reports">
                    <ListItemIcon>
                        <AutoStoriesOutlinedIcon color={isActive("/Teacher/private-lesson-reports") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="私教课成长报告" />
                </ListItemButton>
                <ListItemButton component={Link} to="/Teacher/complain">
                    <ListItemIcon>
                        <AnnouncementOutlinedIcon color={isActive("/Teacher/complain") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="问题反馈" />
                </ListItemButton>
            </React.Fragment>
            <Divider sx={{ my: 1 }} />
            <React.Fragment>
                <ListSubheader component="div" inset>
                    账号
                </ListSubheader>
                <ListItemButton component={Link} to="/Teacher/profile">
                    <ListItemIcon>
                        <AccountCircleOutlinedIcon color={isActive("/Teacher/profile") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="我的" />
                </ListItemButton>
                <ListItemButton component={Link} to="/logout">
                    <ListItemIcon>
                        <ExitToAppIcon color={isActive("/logout") ? 'primary' : 'inherit'} />
                    </ListItemIcon>
                    <ListItemText primary="退出登录" />
                </ListItemButton>
            </React.Fragment>
        </>
    )
}

export default TeacherSideBar
