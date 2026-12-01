'use client';
// Moved verbatim from app/help/page.js.
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon } from './ChevronDownIcon';

const FaqItem = ({ question, answer, isOpen, onClick }) => {
return (
    <div className="border-b border-gray-800 last:border-b-0">
    <button
        onClick={onClick}
        className="flex w-full items-center justify-between py-5 px-6 text-left focus:outline-none group"
    >
        <h3 className="text-lg font-medium text-gray-200 group-hover:text-[#E50914] transition-colors duration-300">
        {question}
        </h3>
        <motion.div
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.3 }}
        >
        <ChevronDownIcon className="h-6 w-6 text-gray-500" />
        </motion.div>
    </button>
    <AnimatePresence>
        {isOpen && (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
        >
            <p className="text-gray-400 leading-relaxed pb-5 px-6">{answer}</p>
        </motion.div>
        )}
    </AnimatePresence>
    </div>
);
};

export { FaqItem };
