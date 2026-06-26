import React from 'react';
import { Divider, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PieChartIcon from '@mui/icons-material/PieChart';
import RadarIcon from '@mui/icons-material/Radar';
import ChecklistIcon from '@mui/icons-material/Checklist';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate, useLocation } from 'react-router-dom';

const sideBarItems = [
    { name: '仪表盘', icon: <DashboardIcon />, path: '/Parent/dashboard' },
    { name: '出勤报告', icon: <PieChartIcon />, path: '/Parent/attendance' },
    { name: '技能成长', icon: <RadarIcon />, path: '/Parent/skills' },
    { name: '动作清单', icon: <ChecklistIcon />, path: '/Parent/actions' },
    { name: '退出登录', icon: <LogoutIcon />, path: '/logout' },
];

const drawerWidth = 250;

const ParentSideBar = () => {
    const navigate = useNavigate();
    const location = useLocation();

    return (
        <Drawer variant="permanent" sx={{ width: drawerWidth, flexShrink: 0, [`& .MuiDrawer-paper`]: { width: drawerWidth } }}>
            <Toolbar />
            <List>
                {sideBarItems.map((item, index) => (
                    <React.Fragment key={item.name}>
                        <ListItemButton onClick={() => navigate(item.path)}
                            selected={location.pathname === item.path}>
                            <ListItemIcon>{item.icon}</ListItemIcon>
                            <ListItemText primary={item.name} />
                        </ListItemButton>
                        {index === 0 && <Divider />}
                    </React.Fragment>
                ))}
            </List>
        </Drawer>
    );
};

export default ParentSideBar;
