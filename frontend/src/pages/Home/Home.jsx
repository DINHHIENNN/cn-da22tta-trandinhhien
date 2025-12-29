import React from "react";
import { Link } from "react-router-dom";
import "../../styles/Home.css";
import HomeIllustration from "../../assets/images/h.png";
const Home = () => {
    return (
        <div className="home-container">

            {/* --- HERO SECTION: Bright, Clean, Modern --- */}
            {/* --- HERO SECTION --- */}
            <section className="hero">
                <div className="hero-text">
                    <h1>Learn Vietnamese the Smart Way</h1>
                    <p>
                        A modern platform designed to help you master Vietnamese naturally —
                        through interactive lessons, real-life dialogues, and AI-powered practice.
                        Start learning confidently like you would with top English learning apps.
                    </p>

                    <Link to="/courses" className="btn-primary">
                        Start Learning Now → {/* Icon mũi tên hiện đại hơn */}
                    </Link>
                </div>

                <img
                    className="hero-img"
                    // THAY THẾ bằng URL hình ảnh minh họa chất lượng cao hơn (dạng vector/illustration)
                    src={HomeIllustration}
                    alt="Vietnamese learning platform"
                />
            </section>

            {/* --- FEATURES SECTION: Similar to English Learning Platforms --- */}
            <section className="features">
                <h2>Your All-in-One Vietnamese Learning Experience</h2>

                <div className="feature-list">
                    <div className="feature-card">
                        <h3>📘 Interactive Lessons</h3>
                        <p>
                            Bite-sized lessons designed like leading English learning apps —
                            simple, intuitive, and highly engaging for faster progress.
                        </p>
                    </div>

                    <div className="feature-card">
                        <h3>🎧 Native-Speaker Audio</h3>
                        <p>
                            Improve listening and pronunciation with high-quality audio recorded
                            by real Vietnamese native speakers.
                        </p>
                    </div>

                    <div className="feature-card">
                        <h3>🎯 Personalized Learning Path</h3>
                        <p>
                            Whether you're a complete beginner or experienced learner, your
                            study roadmap adjusts to your level and pace.
                        </p>
                    </div>

                    <div className="feature-card">
                        <h3>💬 Real-life Conversations</h3>
                        <p>
                            Practice real Vietnamese dialogues commonly used in travel, study,
                            work, and daily communication.
                        </p>
                    </div>
                </div>
            </section>

            {/* --- TESTIMONIALS: UI Like English Learning Apps --- */}
            <section className="testimonials">
                <h2>Trusted by Learners Worldwide 🌍</h2>

                <div className="testimonial-grid">
                    <blockquote className="testimonial-card">
                        <p>
                            “Feels just like learning English on Duolingo — but for Vietnamese.
                            Very fun and addicting to learn every day!”
                        </p>
                        <footer>— Sarah K. (USA)</footer>
                    </blockquote>

                    <blockquote className="testimonial-card">
                        <p>
                            “The structured lessons and native audio helped me improve much
                            faster than traditional textbooks.”
                        </p>
                        <footer>— Kenji T. (Japan)</footer>
                    </blockquote>

                    <blockquote className="testimonial-card">
                        <p>
                            “Perfect for beginners. The daily practice reminders really helped me
                            stay consistent.”
                        </p>
                        <footer>— Maria L. (Brazil)</footer>
                    </blockquote>
                </div>
            </section>
        </div>
    );
};

export default Home;
