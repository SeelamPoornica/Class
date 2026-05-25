import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { createAgent, tool } from 'langchain'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import * as z from 'zod'

type ChatMessage = {
  role: 'user' | 'assistant'
  text: string
}

type ToolUse = {
  name: string
  input: string
}

const readBody = async (req: import('node:http').IncomingMessage) => {
  let body = ''

  for await (const chunk of req) {
    body += chunk
  }

  return body
}

const calculateExpression = (expression: string) => {
  const normalized = expression.replace(/\s+/g, '')

  if (!/^[\d+\-*/().%]+$/.test(normalized)) {
    return 'Only numbers, parentheses, and + - * / % operators are supported.'
  }

  try {
    const value = Function(`"use strict"; return (${normalized})`)() as unknown
    return typeof value === 'number' && Number.isFinite(value) ? String(value) : 'The result is not a finite number.'
  } catch {
    return 'That expression could not be calculated.'
  }
}

const convertUnits = (value: number, from: string, to: string) => {
  const key = `${from.toLowerCase()}_to_${to.toLowerCase()}`
  const conversions: Record<string, number> = {
    celsius_to_fahrenheit: 9 / 5,
    fahrenheit_to_celsius: 5 / 9,
    kilometers_to_miles: 0.621371,
    miles_to_kilometers: 1.60934,
    meters_to_feet: 3.28084,
    feet_to_meters: 0.3048,
    kilograms_to_pounds: 2.20462,
    pounds_to_kilograms: 0.453592,
  }

  if (key === 'celsius_to_fahrenheit') {
    return `${value} celsius = ${value * conversions[key] + 32} fahrenheit`
  }

  if (key === 'fahrenheit_to_celsius') {
    return `${value} fahrenheit = ${(value - 32) * conversions[key]} celsius`
  }

  const multiplier = conversions[key]

  if (!multiplier) {
    return `Unsupported conversion from ${from} to ${to}. Supported units: celsius, fahrenheit, kilometers, miles, meters, feet, kilograms, pounds.`
  }

  return `${value} ${from} = ${value * multiplier} ${to}`
}

const createTools = (toolUses: ToolUse[]) => [
  tool(
    ({ expression }) => {
      toolUses.push({ name: 'calculator', input: expression })
      return calculateExpression(expression)
    },
    {
      name: 'calculator',
      description: 'Calculate arithmetic expressions with numbers and + - * / % parentheses.',
      schema: z.object({
        expression: z.string().describe('The arithmetic expression to calculate, such as "(25 * 4) / 2".'),
      }),
    },
  ),
  tool(
    ({ timezone }) => {
      const targetTimezone = timezone || 'Asia/Kolkata'
      toolUses.push({ name: 'current_time', input: targetTimezone })

      return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'full',
        timeStyle: 'long',
        timeZone: targetTimezone,
      }).format(new Date())
    },
    {
      name: 'current_time',
      description: 'Get the current date and time for an IANA timezone, such as Asia/Kolkata or America/New_York.',
      schema: z.object({
        timezone: z.string().default('Asia/Kolkata').describe('IANA timezone name. Defaults to Asia/Kolkata.'),
      }),
    },
  ),
  tool(
    ({ value, from, to }) => {
      toolUses.push({ name: 'unit_converter', input: `${value} ${from} to ${to}` })
      return convertUnits(value, from, to)
    },
    {
      name: 'unit_converter',
      description: 'Convert common temperature, distance, and weight units.',
      schema: z.object({
        value: z.number().describe('Numeric value to convert.'),
        from: z.string().describe('Source unit.'),
        to: z.string().describe('Target unit.'),
      }),
    },
  ),
]

const messageContentToText = (content: unknown): string => {
  if (typeof content === 'string') {
    return content
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') {
          return part
        }

        if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') {
          return part.text
        }

        return ''
      })
      .join('')
  }

  return ''
}

const langChainAgentPlugin = (): Plugin => {
  let apiKey = ''

  return {
    name: 'langchain-agent-api',
    configResolved(config) {
      const env = loadEnv(config.mode, process.cwd(), '')
      apiKey = env.GEMINI_API_KEY
    },
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        if (!apiKey) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Missing GEMINI_API_KEY in your .env file.' }))
          return
        }

        try {
          const payload = JSON.parse(await readBody(req)) as { messages?: ChatMessage[] }
          const messages = payload.messages ?? []

          if (!messages.length) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Send at least one message.' }))
            return
          }

          const toolUses: ToolUse[] = []
          const model = new ChatGoogleGenerativeAI({
            apiKey,
            model: 'gemini-2.5-flash',
            temperature: 0.4,
          })
          const agent = createAgent({
            model,
            tools: createTools(toolUses),
            systemPrompt:
              'You are a helpful AI agent. Use tools when they improve accuracy, especially for arithmetic, current time/date, or unit conversions. Keep answers concise and mention important assumptions.',
          })

          const result = await agent.invoke({
            messages: messages.map((message) => ({
              role: message.role === 'assistant' ? 'assistant' : 'user',
              content: message.text,
            })),
          })
          const lastMessage = result.messages.at(-1)
          const reply = messageContentToText(lastMessage?.content)

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ reply, tools: toolUses }))
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Something went wrong.'
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: message }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), langChainAgentPlugin()],
})
