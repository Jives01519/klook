import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { HelpCircle } from 'lucide-react';

const faqSections = [
  {
    question: 'What is FAQ?',
    answer: 'FAQ means frequent asked questions',
  },
  {
    question: '1. To deposit funds',
    answer: [
      'With the massive amount of information on the platform, users should contact customer service to confirm and double-check the client\'s cryptocurrency address before each deposit.',
      'After a successful deposit, users are requested to provide successful transfer receipts for online customer service to update the platform account.',
      'The cryptocurrency address of the recipient and the amount transferred must be the same as the cryptocurrency address details provided for the payment to be effective immediately.',
      'If the user encounters any problem during the deposit process, please contact our online customer service for more information!',
    ],
  },
  {
    question: '2. About Products',
    answer: [
      'The value of the Product is adjusted according to the market value.',
      'The Product is randomly assigned according to the total balance on the user\'s account.',
      'The higher the balance on the user\'s account, the higher the amount of the Product, and therefore the higher the profit.',
      'Every user has the obligation to pay a one time 20% taxes fee once their withdrawal amount has exceeded $25000.',
      'If the user is concerned that the amount of the Product is too high to afford, please do not deposit too much money to start drive traffic.',
    ],
  },
  {
    question: '3. Withdrawal',
    answer: [
      'Withdrawal time is from 10:00 to 22:59 daily.',
      'A 100% credit score is required for all members before any withdrawal can be processed.',
      'A 10% cryptocurrency tax income is applied after each member complete the task for the day.',
    ],
  },
  {
    question: '4. Platform User Mode',
    answer: [
      'Users may invite new users to become platform users and will receive additional referral commissions. The referral incentive is an additional 20%.',
      'Platform users can invite others to become platform agents through agent codes and become your downline. As the upline, you can extract a certain percentage of your downline\'s profit, and the profit obtained by the upline will be directly returned to the upline\'s platform account or the team report.',
      'You can get 20% of your Tier 1 agent\'s profit.',
      'All users of the platform will receive a certain percentage of the platform\'s profits and rewards accordingly, developing a team does not affect the profits and rewards of any users.',
    ],
  },
  {
    question: '5. Operating hours',
    answer: [
      'Users may optimize the Product during the daily operation hours from 10:00 to 22:59.',
    ],
  },
];

export default function FAQ() {
  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <HelpCircle className="h-7 w-7 text-primary" />
        <h1 className="font-display text-2xl font-bold">FAQ</h1>
      </div>

      <Accordion type="single" collapsible className="space-y-2">
        {faqSections.map((section, idx) => (
          <AccordionItem key={idx} value={`faq-${idx}`} className="rounded-lg border bg-card px-4">
            <AccordionTrigger className="text-left font-semibold text-sm sm:text-base">
              {section.question}
            </AccordionTrigger>
            <AccordionContent>
              {typeof section.answer === 'string' ? (
                <p className="text-muted-foreground text-sm">{section.answer}</p>
              ) : (
                <ul className="space-y-2 list-disc pl-5">
                  {section.answer.map((item, i) => (
                    <li key={i} className="text-muted-foreground text-sm">{item}</li>
                  ))}
                </ul>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <div className="rounded-lg border bg-accent/30 p-4 text-center">
        <p className="text-sm text-muted-foreground">
          <strong>Notice:</strong> For further explanation, please click "Support" on the platform to contact our online customer service.
        </p>
      </div>
    </div>
  );
}
