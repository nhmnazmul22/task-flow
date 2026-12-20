import Opening from "./sections/Opening";
import Structure from "./sections/Structure";
import Features from "./sections/Features";
import Workflow from "./sections/Workflow";
import HowItWorks from "./sections/HowItWorks";
import CTA from "./sections/CTA";

const Home = () => {
  return (
    <div>
      <Opening />
      <Structure />
      <Features />
      <Workflow />
      <HowItWorks />
      <CTA />
    </div>
  );
};

export default Home;
