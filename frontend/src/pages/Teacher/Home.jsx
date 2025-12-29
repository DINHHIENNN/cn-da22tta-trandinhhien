import Banner from "../../components/layout/Banner";
import Features from "../../components/layout/Features";
import HighlightCourses from "../../components/layout/HighlightCourses";
import Footer from "../../components/layout/Footer";
//import "./styles/Home.css"; // nếu muốn thêm style global cho Home

const Home = () => {
    return (
        <div className="home-container">
            <Banner />
            <Features />
            <HighlightCourses />
            <Footer />
        </div>
    );
};

export default Home;