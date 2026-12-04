"use client";

import { motion, MotionConfigContext } from "motion/react";
import { useContext } from "react";

const STEPS = [
  {
    action: "Open the login page",
    expected: "The login form is shown",
    code: ['page.goto("/login")'],
  },
  {
    action: "Enter username alex.santos and the practice password",
    expected: "Both fields are filled in",
    code: ['page.get_by_label("Username").fill("alex.santos")', 'page.get_by_label("Password").fill("practice123")'],
  },
  {
    action: "Click Log in",
    expected: "The dashboard opens",
    code: ['page.get_by_role("button", name="Log in").click()', 'expect(page).to_have_url(re.compile("/dashboard"))'],
  },
];

/** The landing page's one moment: a manual test case turning into Playwright, line by line. */
export function StepBridge() {
  // With ?motion=off render the final state at once (no fade either). Read from the
  // MotionConfig set by the layout, so server and browser render the same markup.
  const reduce = useContext(MotionConfigContext).reducedMotion === "always";
  return (
    <figure className="bridge">
      <figcaption className="bridge-caption">
        <span>Manual test case</span>
        <span>Playwright, in Python</span>
      </figcaption>
      <ol className="bridge-steps">
        {STEPS.map((step, i) => (
          <motion.li
            key={step.action}
            className="bridge-step"
            initial={reduce ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.18, duration: 0.3, ease: "easeOut" }}
          >
            <div className="bridge-manual">
              <span className="bridge-num" aria-hidden>
                {i + 1}
              </span>
              <div>
                <p className="bridge-action">{step.action}</p>
                <p className="bridge-expected">Expected: {step.expected}</p>
              </div>
            </div>
            <pre className="bridge-code">
              <code>{step.code.join("\n")}</code>
            </pre>
          </motion.li>
        ))}
      </ol>
    </figure>
  );
}
