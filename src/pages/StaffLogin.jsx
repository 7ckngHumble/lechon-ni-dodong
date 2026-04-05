import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
function StaffLogin() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/");
  }, [navigate]);
  return null;
}
export default StaffLogin;
